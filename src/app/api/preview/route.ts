import { NextResponse } from "next/server";

/** Team news for a match from ESPN's free feed: starting XIs + formations (published ~1 hour before kick-off). */
export const revalidate = 300;

export type Lineup = { team: string; homeAway: "home" | "away"; formation: string | null; starters: { name: string; pos: string; num: string | null }[]; subs: string[] };

type Roster = { homeAway: "home" | "away"; formation?: string; team?: { displayName?: string }; roster?: { starter?: boolean; jersey?: string; athlete?: { displayName?: string; shortName?: string }; position?: { abbreviation?: string } }[] };

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  const league = sp.get("league") ?? "eng.1";
  if (!/^\d{5,12}$/.test(id) || !/^[a-z0-9._]{3,30}$/.test(league)) return NextResponse.json({ lineups: [] }, { status: 400 });
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/summary?event=${id}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) });
    const j = (await r.json()) as { rosters?: Roster[] };
    const lineups: Lineup[] = (j.rosters ?? [])
      .filter((x) => (x.roster ?? []).some((p) => p.starter))
      .map((x) => ({
        team: x.team?.displayName ?? "",
        homeAway: x.homeAway,
        formation: x.formation ?? null,
        starters: (x.roster ?? []).filter((p) => p.starter).map((p) => ({ name: p.athlete?.displayName ?? "", pos: p.position?.abbreviation ?? "", num: p.jersey ?? null })),
        subs: (x.roster ?? []).filter((p) => !p.starter).map((p) => p.athlete?.shortName ?? p.athlete?.displayName ?? "").filter(Boolean),
      }));
    return NextResponse.json({ lineups }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ lineups: [] });
  }
}
