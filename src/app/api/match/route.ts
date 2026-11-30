import { NextResponse } from "next/server";

/** One match in detail from ESPN's free feed: goals, cards, subs, stats, line-ups. */
export type MatchEvent = { minute: string; side: "home" | "away"; kind: "goal" | "pen" | "own" | "yellow" | "red" | "sub"; text: string };
export type MatchStat = { label: string; home: string; away: string };
export type MatchLineup = { side: "home" | "away"; formation: string | null; starters: { name: string; num: string | null }[]; subs: string[] };
export type MatchDetail = { events: MatchEvent[]; stats: MatchStat[]; lineups: MatchLineup[]; venue: string | null; attendance: number | null; referee: string | null };

type Sum = {
  header?: { competitions?: { competitors?: { homeAway: "home" | "away"; team?: { id?: string } }[] }[] };
  keyEvents?: { type?: { type?: string }; clock?: { displayValue?: string }; team?: { id?: string }; participants?: { athlete?: { displayName?: string } }[]; text?: string; shortText?: string }[];
  boxscore?: { teams?: { team?: { id?: string }; statistics?: { name: string; displayValue: string }[] }[] };
  rosters?: { homeAway: "home" | "away"; formation?: string; roster?: { starter?: boolean; jersey?: string; athlete?: { displayName?: string; shortName?: string } }[] }[];
  gameInfo?: { venue?: { fullName?: string }; attendance?: number; officials?: { displayName?: string }[] };
};

const STATS: [string, string, boolean?][] = [
  ["possessionPct", "Possession", true],
  ["totalShots", "Shots"],
  ["shotsOnTarget", "On target"],
  ["wonCorners", "Corners"],
  ["foulsCommitted", "Fouls"],
  ["offsides", "Offsides"],
  ["saves", "Saves"],
];

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  const league = sp.get("league") ?? "eng.1";
  if (!/^\d{5,12}$/.test(id) || !/^[a-z0-9._]{3,30}$/.test(league)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/summary?event=${id}`, { next: { revalidate: 30 }, signal: AbortSignal.timeout(8000) });
    const j = (await r.json()) as Sum;
    const comps = j.header?.competitions?.[0]?.competitors ?? [];
    const homeId = comps.find((c) => c.homeAway === "home")?.team?.id;
    const sideOf = (teamId?: string): "home" | "away" => (teamId && teamId === homeId ? "home" : "away");

    const events: MatchEvent[] = [];
    for (const k of j.keyEvents ?? []) {
      const t = k.type?.type ?? "";
      const who = k.participants?.map((p) => p.athlete?.displayName).filter(Boolean) as string[] | undefined;
      let kind: MatchEvent["kind"] | null = null;
      if (/own-goal/.test(t)) kind = "own";
      else if (/penalty---scored|penalty-scored/.test(t)) kind = "pen";
      else if (/goal/.test(t)) kind = "goal";
      else if (/red-card/.test(t)) kind = "red";
      else if (/yellow-card/.test(t)) kind = "yellow";
      else if (/substitution/.test(t)) kind = "sub";
      if (!kind || !k.team?.id) continue;
      const text = kind === "sub" && who && who.length >= 2 ? `${who[0]} on for ${who[1]}` : (who?.[0] ?? k.shortText ?? "");
      events.push({ minute: k.clock?.displayValue ?? "", side: sideOf(k.team.id), kind, text });
    }

    const teams = j.boxscore?.teams ?? [];
    const hs = teams.find((t) => t.team?.id === homeId)?.statistics ?? [];
    const as = teams.find((t) => t.team?.id && t.team.id !== homeId)?.statistics ?? [];
    const stats: MatchStat[] = [];
    for (const [name, label, pct] of STATS) {
      const x = hs.find((s) => s.name === name)?.displayValue;
      const y = as.find((s) => s.name === name)?.displayValue;
      if (x == null || y == null) continue;
      stats.push({ label, home: pct ? `${Math.round(Number(x))}%` : x, away: pct ? `${Math.round(Number(y))}%` : y });
    }

    const lineups: MatchLineup[] = (j.rosters ?? [])
      .filter((x) => (x.roster ?? []).some((p) => p.starter))
      .map((x) => ({
        side: x.homeAway,
        formation: x.formation ?? null,
        starters: (x.roster ?? []).filter((p) => p.starter).map((p) => ({ name: p.athlete?.displayName ?? "", num: p.jersey ?? null })),
        subs: (x.roster ?? []).filter((p) => !p.starter).map((p) => p.athlete?.shortName ?? p.athlete?.displayName ?? "").filter(Boolean),
      }));

    const body: MatchDetail = {
      events,
      stats: stats.every((s) => s.home === "0" && s.away === "0") ? [] : stats,
      lineups,
      venue: j.gameInfo?.venue?.fullName ?? null,
      attendance: j.gameInfo?.attendance || null,
      referee: j.gameInfo?.officials?.[0]?.displayName ?? null,
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
