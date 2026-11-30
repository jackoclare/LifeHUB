import { NextResponse } from "next/server";

/** Top scorers + assists for a league (ESPN, free). */
export type Leader = { name: string; team: string; logo: string | null; value: number; played: number | null };

type Raw = { name: string; leaders?: { value: number; displayValue?: string; athlete?: { displayName?: string; team?: { displayName?: string; logos?: { href?: string }[] } } }[] };

export async function GET(req: Request) {
  const league = new URL(req.url).searchParams.get("league") ?? "eng.1";
  if (!/^[a-z0-9._]{3,30}$/.test(league)) return NextResponse.json({ goals: [], assists: [] }, { status: 400 });
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/statistics`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) });
    const j = (await r.json()) as { stats?: Raw[] };
    const pick = (name: string): Leader[] =>
      (j.stats?.find((c) => c.name === name)?.leaders ?? []).slice(0, 20).map((l) => ({
        name: l.athlete?.displayName ?? "",
        team: l.athlete?.team?.displayName ?? "",
        logo: l.athlete?.team?.logos?.[0]?.href ?? null,
        value: Number(l.value) || 0,
        played: Number((l.displayValue ?? "").match(/Matches:\s*(\d+)/)?.[1]) || null,
      }));
    return NextResponse.json({ goals: pick("goalsLeaders"), assists: pick("assistsLeaders") }, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ goals: [], assists: [] });
  }
}
