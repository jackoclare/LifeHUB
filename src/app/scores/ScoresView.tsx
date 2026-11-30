"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ListOrdered, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Sheet } from "@/components/ui";
import type { LeagueDay, Match } from "@/app/api/scores/route";
import type { Standing } from "@/app/api/standings/route";
import { LEAGUES, leagueByCode, type League } from "@/lib/leagues";

/** Scores & fixtures: every English league + Europe's top leagues and cups. Live scores refresh every 30s. */

const TZ = "Europe/London";
const ukDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
const shift = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const FILTER_KEY = "mlh.scores.filter.v1";
type Filter = "all" | League["group"] | string;

export function ScoresView() {
  const today = ukDay(new Date());
  const [date, setDate] = useState(today);
  const [filter, setFilter] = useState<Filter>("all");
  const [data, setData] = useState<LeagueDay[] | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  const [table, setTable] = useState<League | null>(null);

  useEffect(() => {
    try {
      const f = localStorage.getItem(FILTER_KEY);
      if (f) setFilter(f);
    } catch {
      /* ignore */
    }
  }, []);
  const pick = (f: Filter) => {
    setFilter(f);
    try {
      localStorage.setItem(FILTER_KEY, f);
    } catch {
      /* ignore */
    }
  };

  const codes = useMemo(() => (filter === "all" ? LEAGUES : LEAGUES.filter((l) => l.group === filter || l.code === filter)).map((l) => l.code), [filter]);

  useEffect(() => {
    let alive = true;
    setData(null);
    const load = () =>
      fetch(`/api/scores?date=${date}&leagues=${codes.join(",")}`)
        .then((r) => r.json())
        .then((j: { leagues?: LeagueDay[] }) => alive && setData(j.leagues ?? []))
        .catch(() => alive && setData([]));
    load();
    const t = date === today ? setInterval(load, 30_000) : undefined;
    return () => {
      alive = false;
      if (t) clearInterval(t);
    };
  }, [date, codes, today]);

  const days = Array.from({ length: 11 }, (_, i) => shift(today, i - 3));
  const liveCount = (data ?? []).reduce((n, l) => n + l.matches.filter((m) => m.state === "in").length, 0);

  return (
    <div className="mx-auto max-w-2xl">
      {/* Day strip */}
      <div className="mb-3 flex items-center gap-1">
        <button onClick={() => setDate(shift(date, -1))} aria-label="Previous day" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
          <ChevronLeft size={16} />
        </button>
        <div className="-mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 [scrollbar-width:none]">
          {days.map((d) => {
            const lbl = d === today ? "Today" : d === shift(today, -1) ? "Yesterday" : d === shift(today, 1) ? "Tomorrow" : new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
            return (
              <button key={d} onClick={() => setDate(d)} className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold ${d === date ? "bg-ink text-bg" : "bg-surface-2 text-muted"}`}>
                {lbl}
              </button>
            );
          })}
        </div>
        <button onClick={() => setDate(shift(date, 1))} aria-label="Next day" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Filters */}
      <div className="-mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {(["all", "English", "Europe", "Cups"] as const).map((f) => (
          <button key={f} onClick={() => pick(f)} className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold ${filter === f ? "bg-accent text-white" : "bg-surface text-muted"}`}>
            {f === "all" ? "All" : f === "Europe" ? "Top leagues" : f}
          </button>
        ))}
        <span className="mx-1 w-px shrink-0 bg-line" />
        {LEAGUES.filter((l) => l.group !== "Cups").map((l) => (
          <button key={l.code} onClick={() => pick(l.code)} className={`h-8 shrink-0 rounded-full px-3 text-[13px] font-semibold ${filter === l.code ? "bg-accent text-white" : "bg-surface text-muted"}`}>
            {l.short}
          </button>
        ))}
      </div>

      {liveCount > 0 && (
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <span className="live-dot" /> {liveCount} live now · updates every 30 seconds
        </p>
      )}

      {data === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-40 animate-pulse" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">No matches {date === today ? "today" : "on this day"} in these leagues.</p>
      ) : (
        <div className="space-y-3">
          {data.map((l) => {
            const open = !closed.includes(l.code);
            const lg = leagueByCode(l.code);
            return (
              <section key={l.code} className="overflow-hidden rounded-[1.4rem] bg-surface">
                <div className="flex items-center gap-2 px-4 py-3">
                  <button onClick={() => setClosed((c) => (open ? [...c, l.code] : c.filter((x) => x !== l.code)))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className="truncate font-bold">{l.name}</span>
                    <span className="text-xs text-faint">{l.matches.length}</span>
                    <ChevronDown size={16} className={`text-faint transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {lg && lg.group !== "Cups" && (
                    <button onClick={() => setTable(lg)} className="flex h-8 items-center gap-1 rounded-full bg-surface-2 px-3 text-xs font-semibold text-muted">
                      <ListOrdered size={13} /> Table
                    </button>
                  )}
                </div>
                {open && (
                  <ul className="border-t border-line">
                    {l.matches.map((m) => (
                      <MatchRow key={m.id} m={m} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <p className="mt-4 text-center text-[11px] text-faint">Scores from ESPN · times are UK time</p>
      <TableSheet league={table} onClose={() => setTable(null)} />
    </div>
  );
}

function MatchRow({ m }: { m: Match }) {
  const live = m.state === "in";
  const villa = /aston villa/i.test(m.home.name + m.away.name);
  return (
    <li className={`flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 ${villa ? "bg-[#670E36]/25" : ""}`}>
      <span className={`w-12 shrink-0 text-xs font-bold tabular-nums ${live ? "text-[#30d158]" : "text-faint"}`}>{m.state === "pre" ? hhmm(m.ko) : m.status}</span>
      <div className="min-w-0 flex-1 space-y-1">
        <Team s={m.home} done={m.state !== "pre"} />
        <Team s={m.away} done={m.state !== "pre"} />
      </div>
    </li>
  );
}

function Team({ s, done }: { s: Match["home"]; done: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {s.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.logo} alt="" loading="lazy" className="size-5 shrink-0 object-contain" />
      ) : (
        <span className="size-5 shrink-0 rounded-full bg-surface-2" />
      )}
      <span className={`min-w-0 flex-1 truncate text-sm ${done && s.winner ? "font-bold" : done ? "text-muted" : ""}`}>{s.short}</span>
      {s.score != null && <span className={`text-sm tabular-nums ${s.winner ? "font-extrabold" : "font-semibold text-muted"}`}>{s.score}</span>}
    </div>
  );
}

function TableSheet({ league, onClose }: { league: League | null; onClose: () => void }) {
  const [groups, setGroups] = useState<{ name: string | null; rows: Standing[] }[] | null>(null);
  useEffect(() => {
    if (!league) return;
    setGroups(null);
    fetch(`/api/standings?league=${league.code}`)
      .then((r) => r.json())
      .then((j) => setGroups(j.groups ?? []))
      .catch(() => setGroups([]));
  }, [league]);
  return (
    <Sheet open={!!league} title={league ? `${league.name} table` : ""} onClose={onClose}>
      {!groups ? (
        <p className="py-8 text-center text-sm text-muted">Loading…</p>
      ) : !groups.length ? (
        <p className="py-8 text-center text-sm text-muted">No table available.</p>
      ) : (
        groups.map((g, gi) => (
          <div key={gi} className="mb-4">
            {g.name && groups.length > 1 && <p className="mb-1 text-xs font-bold text-faint">{g.name}</p>}
            <table className="w-full text-sm">
              <thead className="text-[11px] text-faint">
                <tr>
                  <th className="w-7 py-1 text-left font-medium">#</th>
                  <th className="py-1 text-left font-medium">Team</th>
                  <th className="w-8 py-1 text-right font-medium">P</th>
                  <th className="w-10 py-1 text-right font-medium">GD</th>
                  <th className="w-10 py-1 text-right font-medium">Pts</th>
                </tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.team} className={/aston villa/i.test(r.team) ? "villa-row font-semibold" : ""}>
                    <td className="py-1.5 pl-1 tabular-nums text-muted">{r.rank}</td>
                    <td className="py-1.5">
                      <span className="flex items-center gap-2">
                        {r.logo && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.logo} alt="" loading="lazy" className="size-5 object-contain" />
                        )}
                        <span className="truncate">{r.short}</span>
                      </span>
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-muted">{r.p}</td>
                    <td className="py-1.5 text-right tabular-nums text-muted">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                    <td className="py-1.5 pr-1 text-right font-semibold tabular-nums">{r.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
      <button onClick={onClose} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-surface-2 py-2.5 text-sm font-semibold">
        <X size={14} /> Close
      </button>
    </Sheet>
  );
}
