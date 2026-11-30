import { NextResponse } from "next/server";

/**
 * Villa hub data from ESPN's free public football feed (no key): full Premier League table,
 * Villa's recent results and upcoming fixtures. Cached 10 minutes on Vercel and shared.
 */
export const revalidate = 600;

const VILLA = "362";
const BASE = "https://site.api.espn.com/apis";

type Comp = { homeAway: "home" | "away"; team: { id: string; displayName: string; shortDisplayName?: string; logo?: string; logos?: { href: string }[] }; score?: { displayValue?: string } | string; winner?: boolean };
type Ev = { id: string; date: string; competitions: { competitors: Comp[]; status: { type: { name: string; completed?: boolean } }; venue?: { fullName?: string } }[]; season?: { slug?: string }; league?: { name?: string } };

export type TableRow = { rank: number; id: string; team: string; short: string; logo: string | null; p: number; w: number; d: number; l: number; gd: number; pts: number };
export type VillaGame = { id: string; date: string; opp: string; oppLogo: string | null; home: boolean; us: number | null; them: number | null; res: "W" | "D" | "L" | null; venue: string | null; comp: string | null };
export type VillaData = { table: TableRow[]; villa: TableRow | null; form: VillaGame[]; next: VillaGame[]; season: string | null; results?: VillaGame[]; error?: string };

const logoOf = (t: Comp["team"]) => t.logo ?? t.logos?.[0]?.href ?? null;
const scoreOf = (c: Comp) => {
  const v = typeof c.score === "string" ? c.score : c.score?.displayValue;
  const n = v == null || v === "" ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
};

function toGame(e: Ev): VillaGame | null {
  const c = e.competitions?.[0];
  if (!c) return null;
  const us = c.competitors.find((x) => x.team.id === VILLA);
  const them = c.competitors.find((x) => x.team.id !== VILLA);
  if (!us || !them) return null;
  const a = scoreOf(us);
  const b = scoreOf(them);
  const done = c.status?.type?.completed || c.status?.type?.name === "STATUS_FULL_TIME";
  return {
    id: String(e.id),
    date: e.date,
    opp: them.team.shortDisplayName ?? them.team.displayName,
    oppLogo: logoOf(them.team),
    home: us.homeAway === "home",
    us: done ? a : null,
    them: done ? b : null,
    res: done && a != null && b != null ? (a > b ? "W" : a < b ? "L" : "D") : null,
    venue: c.venue?.fullName ?? null,
    comp: e.league?.name ?? null,
  };
}

async function get<T>(url: string): Promise<T> {
  const r = await fetch(url, { next: { revalidate: 600 }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`ESPN ${r.status}`);
  return r.json();
}

export async function GET() {
  try {
    const [st, past, future] = await Promise.all([
      get<{ children?: { standings?: { seasonDisplayName?: string; entries?: { team: Comp["team"] & { abbreviation?: string }; stats: { name: string; value?: number }[] }[] } }[] }>(`${BASE}/v2/sports/soccer/eng.1/standings`),
      get<{ events?: Ev[] }>(`${BASE}/site/v2/sports/soccer/eng.1/teams/${VILLA}/schedule`).catch(() => ({ events: [] as Ev[] })),
      get<{ events?: Ev[] }>(`${BASE}/site/v2/sports/soccer/eng.1/teams/${VILLA}/schedule?fixture=true`).catch(() => ({ events: [] as Ev[] })),
    ]);
    const s = st.children?.[0]?.standings;
    const stat = (e: { stats: { name: string; value?: number }[] }, n: string) => Number(e.stats.find((x) => x.name === n)?.value ?? 0);
    const table: TableRow[] = (s?.entries ?? [])
      .map((e) => ({
        rank: stat(e, "rank"),
        id: e.team.id,
        team: e.team.displayName,
        short: e.team.shortDisplayName ?? e.team.displayName,
        logo: logoOf(e.team),
        p: stat(e, "gamesPlayed"),
        w: stat(e, "wins"),
        d: stat(e, "ties"),
        l: stat(e, "losses"),
        gd: stat(e, "pointDifferential"),
        pts: stat(e, "points"),
      }))
      .sort((a, b) => a.rank - b.rank);
    const results = (past.events ?? [])
      .map(toGame)
      .filter((g): g is VillaGame => !!g && g.res !== null)
      .sort((a, b) => b.date.localeCompare(a.date));
    const form = results.slice(0, 5);
    const now = Date.now();
    const next = (future.events ?? [])
      .map(toGame)
      .filter((g): g is VillaGame => !!g && new Date(g.date).getTime() > now - 3 * 3600e3)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3);
    const body: VillaData = { table, villa: table.find((t) => t.id === VILLA) ?? null, form, next, season: s?.seasonDisplayName ?? null, results };
    return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } });
  } catch (e) {
    const body: VillaData = { table: [], villa: null, form: [], next: [], season: null, error: e instanceof Error ? e.message : "Couldn't load" };
    return NextResponse.json(body, { status: 200 });
  }
}
