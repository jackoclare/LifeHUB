"use client";

import Link from "next/link";
import { ArrowUpRight, Goal } from "lucide-react";
import { useEffect, useState } from "react";
import type { LeagueDay } from "@/app/api/scores/route";
import { useMyTeams } from "@/lib/myTeams";

/** Home card: today's games across every league (live first, then English leagues first) with live scores. Hidden on blank days. */
const TZ = "Europe/London";

export function FootballToday() {
  const [days, setDays] = useState<LeagueDay[] | null>(null);
  const { has } = useMyTeams();
  useEffect(() => {
    let alive = true;
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
    const load = () =>
      fetch(`/api/scores?date=${date}`)
        .then((r) => r.json())
        .then((j: { leagues?: LeagueDay[] }) => alive && setDays(j.leagues ?? []))
        .catch(() => alive && setDays([]));
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (!days?.length) return null;
  const rows = days.flatMap((l) => l.matches.map((m) => ({ ...m, league: l.name })));
  const order = { in: 0, pre: 1, post: 2 } as const;
  const mine = (m: (typeof rows)[number]) => (has(m.home.name) || has(m.away.name) ? 0 : 1);
  rows.sort((a, b) => mine(a) - mine(b) || order[a.state] - order[b.state]);
  const shown = rows.slice(0, 6);
  const live = rows.filter((m) => m.state === "in").length;

  return (
    <section className="mb-6">
      <div className="mb-3 flex items-center gap-3">
        <span className="hub-badge grid size-9 place-items-center rounded-xl">
          <Goal size={17} strokeWidth={2.3} />
        </span>
        <h2 className="flex-1 font-display text-lg font-bold tracking-tight">Football today</h2>
        {live > 0 && (
          <span className="flex items-center gap-1.5 text-xs font-semibold">
            <span className="live-dot" /> {live} live
          </span>
        )}
        <Link href="/scores" className="grid size-8 place-items-center rounded-full bg-surface-2 text-muted hover:text-ink" aria-label="All scores">
          <ArrowUpRight size={15} />
        </Link>
      </div>
      <Link href="/scores" className="block overflow-hidden rounded-[1.4rem] bg-surface">
        <ul>
          {shown.map((m) => (
            <li key={m.id} className={`flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 ${/aston villa/i.test(m.home.name + m.away.name) ? "bg-[#670E36]/25" : ""}`}>
              <span className={`w-11 shrink-0 text-xs font-bold tabular-nums ${m.state === "in" ? "text-[#30d158]" : "text-faint"}`}>
                {m.state === "pre" ? new Date(m.ko).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) : m.status}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                <span className={m.home.winner ? "font-bold" : ""}>{m.home.short}</span>
                <span className="mx-1.5 font-bold tabular-nums">{m.state === "pre" ? "v" : `${m.home.score ?? 0}–${m.away.score ?? 0}`}</span>
                <span className={m.away.winner ? "font-bold" : ""}>{m.away.short}</span>
              </span>
              <span className="hidden max-w-[8rem] shrink-0 truncate text-[11px] text-faint sm:block">{m.league}</span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-4 py-2.5 text-center text-xs font-semibold text-accent">
          {rows.length > shown.length ? `See all ${rows.length} games + every league` : "All leagues, results & tables"} →
        </p>
      </Link>
    </section>
  );
}
