import { NextResponse } from "next/server";
import { LEAGUES } from "@/lib/leagues";

/** Fixtures + results + live scores for a day across many leagues (ESPN, free). */
export const dynamic = "force-dynamic";

export type Side = { name: string; short: string; logo: string | null; score: number | null; winner: boolean };
export type Match = { id: string; ko: string; state: "pre" | "in" | "post"; status: string; clock: string | null; home: Side; away: Side; venue: string | null };
export type LeagueDay = { code: string; name: string; matches: Match[] };

type Comp = { homeAway: "home" | "away"; score?: string; winner?: boolean; team: { displayName: string; shortDisplayName?: string; abbreviation?: string; logo?: string } };
type Ev = { id: string; date: string; competitions: { competitors: Comp[]; venue?: { fullName?: string }; status: { displayClock?: string; type: { state: "pre" | "in" | "post"; shortDetail?: string; detail?: string; name: string } } }[] };

const side = (c: Comp | undefined, state: string): Side => ({
  name: c?.team.displayName ?? "TBC",
  short: c?.team.shortDisplayName ?? c?.team.displayName ?? "TBC",
  logo: c?.team.logo ?? null,
  score: state === "pre" || c?.score == null || c.score === "" ? null : Number(c.score),
  winner: !!c?.winner,
});

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "Bad date" }, { status: 400 });
  const wanted = (sp.get("leagues") ?? "").split(",").filter((c) => LEAGUES.some((l) => l.code === c));
  const codes = wanted.length ? wanted : LEAGUES.map((l) => l.code);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  const ttl = date === today ? 30 : date < today ? 3600 : 1800;
  const ymd = date.replace(/-/g, "");

  const days = await Promise.all(
    codes.map(async (code): Promise<LeagueDay | null> => {
      try {
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${ymd}`, { next: { revalidate: ttl }, signal: AbortSignal.timeout(8000) });
        const j = (await r.json()) as { events?: Ev[] };
        const matches = (j.events ?? [])
          .map((e) => {
            const c = e.competitions?.[0];
            if (!c) return null;
            const st = c.status.type;
            return {
              id: String(e.id),
              ko: e.date,
              state: st.state,
              status: st.state === "post" ? (st.shortDetail ?? "FT") : st.state === "in" ? (/HALF/.test(st.name) ? "HT" : (c.status.displayClock ?? "LIVE")) : "",
              clock: c.status.displayClock ?? null,
              home: side(c.competitors.find((x) => x.homeAway === "home"), st.state),
              away: side(c.competitors.find((x) => x.homeAway === "away"), st.state),
              venue: c.venue?.fullName ?? null,
            } satisfies Match;
          })
          .filter((m): m is Match => !!m)
          .sort((a, b) => a.ko.localeCompare(b.ko));
        if (!matches.length) return null;
        return { code, name: LEAGUES.find((l) => l.code === code)!.name, matches };
      } catch {
        return null;
      }
    }),
  );
  return NextResponse.json({ date, leagues: days.filter(Boolean) }, { headers: { "Cache-Control": `public, s-maxage=${ttl}, stale-while-revalidate=${ttl}` } });
}
