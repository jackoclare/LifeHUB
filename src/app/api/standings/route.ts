import { NextResponse } from "next/server";
import { LEAGUES } from "@/lib/leagues";

/** League table for any league on the Scores page (ESPN, free). */
export const revalidate = 900;

export type Standing = { rank: number; team: string; short: string; logo: string | null; p: number; w: number; d: number; l: number; gd: number; pts: number };

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("league") ?? "";
  if (!LEAGUES.some((l) => l.code === code)) return NextResponse.json({ rows: [] }, { status: 400 });
  try {
    const r = await fetch(`https://site.api.espn.com/apis/v2/sports/soccer/${code}/standings`, { next: { revalidate: 900 }, signal: AbortSignal.timeout(8000) });
    type Entry = { team: { displayName: string; shortDisplayName?: string; logos?: { href: string }[] }; stats: { name: string; value?: number }[] };
    const j = (await r.json()) as { children?: { name?: string; standings?: { entries?: Entry[] } }[] };
    const groups = (j.children ?? []).map((g) => ({
      name: g.name ?? null,
      rows: (g.standings?.entries ?? [])
        .map((e) => {
          const s = (n: string) => Number(e.stats.find((x) => x.name === n)?.value ?? 0);
          return { rank: s("rank"), team: e.team.displayName, short: e.team.shortDisplayName ?? e.team.displayName, logo: e.team.logos?.[0]?.href ?? null, p: s("gamesPlayed"), w: s("wins"), d: s("ties"), l: s("losses"), gd: s("pointDifferential"), pts: s("points") } satisfies Standing;
        })
        .sort((a, b) => a.rank - b.rank),
    }));
    return NextResponse.json({ groups }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ groups: [] });
  }
}
