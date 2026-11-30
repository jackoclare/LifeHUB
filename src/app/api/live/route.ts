import { NextResponse } from "next/server";
import { apiErrors, apiFootball, dayFixtures, findFixture, sameTeam, type ApiFixture } from "@/lib/apiFootball";

/**
 * Live score for one match (matchday mode + goal alerts).
 * GET ?date=YYYY-MM-DD&home=Aston%20Villa&away=Sunderland&ko=<ISO kick-off>
 *
 * Budget (API-Football free plan, 100 requests/day): the day's fixture list is cached 3h, and the live
 * match is only fetched from 20 min before kick-off to 3h after, cached 90s and shared by every caller
 * (≈ 120 calls on a match day at most — usually far fewer, because nobody's asking outside the window).
 */
export const dynamic = "force-dynamic";

export type LiveEvent = { minute: number; extra: number | null; side: "home" | "away"; player: string; kind: "goal" | "pen" | "own" | "red" };
export type LiveMatch = {
  configured: boolean;
  fixtureId?: number;
  status?: string; // NS, 1H, HT, 2H, ET, BT, P, FT, AET, PEN, PST, CANC, SUSP, INT
  elapsed?: number | null;
  extra?: number | null;
  league?: string | null;
  home?: { name: string; logo: string; goals: number | null };
  away?: { name: string; logo: string; goals: number | null };
  events?: LiveEvent[];
  kickoff?: string;
  error?: string;
  note?: string;
  /** Match stats (ESPN): possession, shots, on target, corners… */
  stats?: { label: string; home: string; away: string }[];
  source?: "espn" | "api-football";
};

const json = (b: LiveMatch, maxAge = 60) => NextResponse.json(b, { headers: { "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=30` } });

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") ?? "";
  const home = sp.get("home") ?? "";
  const away = sp.get("away") ?? "";
  const ko = sp.get("ko") ? new Date(sp.get("ko")!).getTime() : null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !home || !away || home.length > 60 || away.length > 60) return json({ configured: true, error: "Bad request" }, 0);

  // 1) ESPN's free public feed — no key and no daily limit, so it can update every 30 seconds
  try {
    const espn = await espnLive(date, home, away, ko);
    if (espn) {
      const live = espn.status !== "NS" && !["FT", "AET", "PEN"].includes(espn.status ?? "");
      return json(espn, live ? 25 : 300);
    }
  } catch {
    /* fall back to API-Football */
  }

  // 2) Backup: API-Football (free plan, 100 requests a day)
  const key = process.env["API_FOOTBALL_KEY"];
  if (!key) return json({ configured: false }, 3600);

  try {
    const day = await dayFixtures(date, key);
    const err = apiErrors(day);
    if (err) return json({ configured: true, error: `API-Football: ${err}` }, 300);
    const fx = findFixture(day.response ?? [], home, away, ko);
    if (!fx) return json({ configured: true, note: "Match not found for that date" }, 600);

    const start = new Date(fx.fixture.date).getTime();
    const now = Date.now();
    const inWindow = now > start - 20 * 60e3 && now < start + 3 * 3600e3;
    let f: ApiFixture = fx;
    if (inWindow) {
      const live = await apiFootball<ApiFixture[]>(`/fixtures?id=${fx.fixture.id}`, key, 90);
      if (!apiErrors(live) && live.response?.[0]) f = live.response[0];
    }

    const homeId = f.teams.home.id;
    const events: LiveEvent[] = (f.events ?? [])
      .filter((e) => (e.type === "Goal" && e.detail !== "Missed Penalty") || (e.type === "Card" && /red/i.test(e.detail)))
      .map((e) => ({
        minute: e.time.elapsed,
        extra: e.time.extra ?? null,
        // an own goal is listed under the team that scored it, so it counts for the other side
        side: (e.team.id === homeId) !== (e.detail === "Own Goal") ? "home" : "away",
        player: e.player.name ?? "Unknown",
        kind: e.type === "Card" ? "red" : e.detail === "Own Goal" ? "own" : e.detail === "Penalty" ? "pen" : "goal",
      }));

    return json(
      {
        configured: true,
        fixtureId: f.fixture.id,
        status: f.fixture.status.short,
        elapsed: f.fixture.status.elapsed,
        extra: f.fixture.status.extra ?? null,
        league: f.league?.name ?? null,
        home: { name: f.teams.home.name, logo: f.teams.home.logo, goals: f.goals?.home ?? null },
        away: { name: f.teams.away.name, logo: f.teams.away.logo, goals: f.goals?.away ?? null },
        events,
        kickoff: f.fixture.date,
        source: "api-football",
      },
      inWindow ? 60 : 900,
    );
  } catch (e) {
    return json({ configured: true, error: `Couldn't load the live score (${(e as Error).message})` }, 30);
  }
}

/* ---------------- ESPN (free, no key) ---------------- */

const ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer";
// Competitions Villa / England might play in
const ESPN_LEAGUES = ["eng.1", "uefa.champions", "uefa.europa", "uefa.europa.conf", "eng.fa", "eng.league_cup", "uefa.nations", "fifa.world", "fifa.worldq.uefa", "uefa.euro", "fifa.friendly", "club.friendly"];

type EspnComp = { homeAway: "home" | "away"; id: string; score?: string; team: { id: string; displayName: string; logo?: string; logos?: { href: string }[] } };
type EspnStatus = { displayClock?: string; period?: number; type: { name: string; state: "pre" | "in" | "post"; detail?: string; shortDetail?: string } };

async function espnJson<T>(url: string, ttl: number): Promise<T> {
  const r = await fetch(url, { next: { revalidate: ttl }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`ESPN ${r.status}`);
  return r.json();
}

function espnStatus(st: EspnStatus): { status: string; elapsed: number | null; extra: number | null } {
  const name = st.type.name;
  const clock = st.displayClock ?? "";
  const m = clock.match(/(\d+)'?(?:\s*\+\s*(\d+))?/);
  const elapsed = m ? Number(m[1]) : null;
  const extra = m?.[2] ? Number(m[2]) : null;
  if (st.type.state === "pre") return { status: /POSTPONED/.test(name) ? "PST" : /CANCEL/.test(name) ? "CANC" : "NS", elapsed: null, extra: null };
  if (st.type.state === "post") return { status: /PEN|SHOOTOUT/.test(name) ? "PEN" : /AET|EXTRA/.test(name) ? "AET" : "FT", elapsed, extra };
  if (/HALFTIME/.test(name)) return { status: "HT", elapsed: 45, extra: null };
  if (/SHOOTOUT/.test(name)) return { status: "P", elapsed, extra };
  return { status: (st.period ?? 1) <= 1 ? "1H" : (st.period ?? 2) === 2 ? "2H" : "ET", elapsed, extra };
}

async function espnLive(date: string, home: string, away: string, ko: number | null): Promise<LiveMatch | null> {
  const ymd = date.replace(/-/g, "");
  const near = ko != null && Math.abs(Date.now() - ko) < 4 * 3600e3;
  const boards = await Promise.all(
    ESPN_LEAGUES.map((l) =>
      espnJson<{ events?: { id: string; date: string; competitions: { competitors: EspnComp[]; status: EspnStatus }[] }[] }>(`${ESPN}/${l}/scoreboard?dates=${ymd}`, near ? 25 : 1800)
        .then((j) => (j.events ?? []).map((e) => ({ league: l, e })))
        .catch(() => []),
    ),
  );
  const found = boards.flat().find(({ e }) => {
    const c = e.competitions?.[0]?.competitors ?? [];
    const h = c.find((x) => x.homeAway === "home")?.team.displayName ?? "";
    const a = c.find((x) => x.homeAway === "away")?.team.displayName ?? "";
    return sameTeam(h, home) && sameTeam(a, away);
  });
  if (!found) return null;
  const { league, e } = found;
  const comp = e.competitions[0];
  const st = espnStatus(comp.status);
  const h = comp.competitors.find((x) => x.homeAway === "home")!;
  const a = comp.competitors.find((x) => x.homeAway === "away")!;
  const goals = (c: EspnComp) => (st.status === "NS" ? null : Number(c.score ?? 0));
  const logo = (c: EspnComp) => c.team.logo ?? c.team.logos?.[0]?.href ?? "";

  let events: LiveEvent[] = [];
  let stats: LiveMatch["stats"];
  if (st.status !== "NS") {
    try {
      const sum = await espnJson<{
        keyEvents?: { type?: { type?: string }; clock?: { displayValue?: string }; team?: { id?: string }; participants?: { athlete?: { displayName?: string } }[]; scoringPlay?: boolean }[];
        boxscore?: { teams?: { team?: { id?: string }; statistics?: { name: string; displayValue: string }[] }[] };
      }>(`${ESPN}/${league}/summary?event=${e.id}`, 25);
      events = (sum.keyEvents ?? [])
        .filter((k) => k.scoringPlay || /red-card/.test(k.type?.type ?? ""))
        .map((k) => {
          const t = k.type?.type ?? "";
          const mm = (k.clock?.displayValue ?? "").match(/(\d+)'?(?:\s*\+\s*(\d+))?/);
          const own = /own/.test(t);
          const teamSide: "home" | "away" = k.team?.id === h.team.id ? "home" : "away";
          return {
            minute: mm ? Number(mm[1]) : 0,
            extra: mm?.[2] ? Number(mm[2]) : null,
            side: teamSide,
            player: k.participants?.[0]?.athlete?.displayName ?? "Unknown",
            kind: /red-card/.test(t) ? "red" : own ? "own" : /penalty/.test(t) ? "pen" : "goal",
          } satisfies LiveEvent;
        });
      const byTeam = (id: string) => sum.boxscore?.teams?.find((t) => t.team?.id === id)?.statistics ?? [];
      const hs = byTeam(h.team.id);
      const as = byTeam(a.team.id);
      const pick = (name: string, label: string, pct = false) => {
        const x = hs.find((s) => s.name === name)?.displayValue;
        const y = as.find((s) => s.name === name)?.displayValue;
        return x != null && y != null ? { label, home: pct ? `${Math.round(Number(x))}%` : x, away: pct ? `${Math.round(Number(y))}%` : y } : null;
      };
      stats = [pick("possessionPct", "Possession", true), pick("totalShots", "Shots"), pick("shotsOnTarget", "On target"), pick("wonCorners", "Corners")].filter((x): x is NonNullable<typeof x> => !!x);
    } catch {
      /* summary slow — score still shows */
    }
  }

  return {
    configured: true,
    status: st.status,
    elapsed: st.elapsed,
    extra: st.extra,
    league: null,
    home: { name: h.team.displayName, logo: logo(h), goals: goals(h) },
    away: { name: a.team.displayName, logo: logo(a), goals: goals(a) },
    events,
    kickoff: e.date,
    stats,
    source: "espn",
  };
}
