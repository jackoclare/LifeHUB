"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ListOrdered, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Sheet } from "@/components/ui";
import type { LeagueDay, Match } from "@/app/api/scores/route";
import type { Standing } from "@/app/api/standings/route";
import type { MatchDetail } from "@/app/api/match/route";
import type { Leader } from "@/app/api/leaders/route";
import { LEAGUES, leagueByCode, type League } from "@/lib/leagues";
import { useMyTeams } from "@/lib/myTeams";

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
  const [match, setMatch] = useState<{ m: Match; league: string } | null>(null);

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

  const { teams, has } = useMyTeams();
  const codes = useMemo(() => (filter === "all" || filter === "mine" ? LEAGUES : LEAGUES.filter((l) => l.group === filter || l.code === filter)).map((l) => l.code), [filter]);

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

  const shown = useMemo(
    () =>
      data === null || filter !== "mine"
        ? data
        : data.map((l) => ({ ...l, matches: l.matches.filter((m) => teams.includes(m.home.name) || teams.includes(m.away.name)) })).filter((l) => l.matches.length),
    [data, filter, teams],
  );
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
        <button onClick={() => pick("mine")} className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 text-[13px] font-semibold ${filter === "mine" ? "bg-accent text-white" : "bg-surface text-muted"}`}>
          <Star size={12} fill="currentColor" /> My teams
        </button>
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
      ) : !shown?.length ? (
        <p className="card p-8 text-center text-sm text-muted">
          {filter === "mine" ? (
            <>
              None of your teams play {date === today ? "today" : "on this day"}.
              <br />
              <span className="text-xs text-faint">Following: {teams.join(", ") || "nobody yet"} · tap any match, then ☆ a team to follow it.</span>
            </>
          ) : (
            <>No matches {date === today ? "today" : "on this day"} in these leagues.</>
          )}
        </p>
      ) : (
        <div className="space-y-3">
          {shown.map((l) => {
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
                      <ListOrdered size={13} /> Table & scorers
                    </button>
                  )}
                </div>
                {open && (
                  <ul className="border-t border-line">
                    {l.matches.map((m) => (
                      <MatchRow key={m.id} m={m} mine={has} onOpen={() => setMatch({ m, league: l.code })} />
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
      <MatchSheet sel={match} onClose={() => setMatch(null)} />
    </div>
  );
}

function MatchRow({ m, onOpen, mine }: { m: Match; onOpen: () => void; mine: (n: string) => boolean }) {
  const live = m.state === "in";
  const villa = /aston villa/i.test(m.home.name + m.away.name);
  return (
    <li onClick={onOpen} className={`flex cursor-pointer items-center gap-3 border-b border-line px-4 py-2.5 transition-colors last:border-0 active:bg-surface-2 ${villa ? "bg-[#670E36]/25" : ""}`}>
      <span className={`w-12 shrink-0 text-xs font-bold tabular-nums ${live ? "text-[#30d158]" : "text-faint"}`}>{m.state === "pre" ? hhmm(m.ko) : m.status}</span>
      <div className="min-w-0 flex-1 space-y-1">
        <Team s={m.home} done={m.state !== "pre"} star={mine(m.home.name)} />
        <Team s={m.away} done={m.state !== "pre"} star={mine(m.away.name)} />
      </div>
    </li>
  );
}

function Team({ s, done, star }: { s: Match["home"]; done: boolean; star?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {s.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.logo} alt="" loading="lazy" className="size-5 shrink-0 object-contain" />
      ) : (
        <span className="size-5 shrink-0 rounded-full bg-surface-2" />
      )}
      <span className={`min-w-0 flex-1 truncate text-sm ${done && s.winner ? "font-bold" : done ? "text-muted" : ""}`}>{s.short}
        {star && <Star size={11} fill="#ffd60a" className="ml-1 inline -translate-y-px text-[#ffd60a]" />}
      </span>
      {s.score != null && <span className={`text-sm tabular-nums ${s.winner ? "font-extrabold" : "font-semibold text-muted"}`}>{s.score}</span>}
    </div>
  );
}

function TableSheet({ league, onClose }: { league: League | null; onClose: () => void }) {
  const { has, toggle } = useMyTeams();
  const [groups, setGroups] = useState<{ name: string | null; rows: Standing[] }[] | null>(null);
  const [view, setView] = useState<"table" | "goals" | "assists">("table");
  const [leaders, setLeaders] = useState<{ goals: Leader[]; assists: Leader[] } | null>(null);
  useEffect(() => {
    if (!league) return;
    setView("table");
    setLeaders(null);
    fetch(`/api/leaders?league=${league.code}`)
      .then((r) => r.json())
      .then(setLeaders)
      .catch(() => setLeaders({ goals: [], assists: [] }));
  }, [league]);
  useEffect(() => {
    if (!league) return;
    setGroups(null);
    fetch(`/api/standings?league=${league.code}`)
      .then((r) => r.json())
      .then((j) => setGroups(j.groups ?? []))
      .catch(() => setGroups([]));
  }, [league]);
  return (
    <Sheet open={!!league} title={league?.name ?? ""} onClose={onClose}>
      <div className="mb-3 flex gap-1.5 rounded-full bg-surface-2 p-1">
        {(["table", "goals", "assists"] as const).map((t) => (
          <button key={t} onClick={() => setView(t)} className={`h-8 flex-1 rounded-full text-[13px] font-semibold ${view === t ? "bg-ink text-bg" : "text-muted"}`}>
            {t === "table" ? "Table" : t === "goals" ? "Top scorers" : "Assists"}
          </button>
        ))}
      </div>
      {view !== "table" ? (
        !leaders ? (
          <p className="py-8 text-center text-sm text-muted">Loading…</p>
        ) : !leaders[view].length ? (
          <p className="py-8 text-center text-sm text-muted">Not available for this league yet.</p>
        ) : (
          <ol className="space-y-0.5">
            {leaders[view].map((p, i) => (
              <li key={p.name + i} className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm ${/aston villa/i.test(p.team) ? "bg-[#670E36]/30 font-semibold" : has(p.team) ? "font-semibold" : ""}`}>
                <span className="w-5 shrink-0 text-right tabular-nums text-faint">{i + 1}</span>
                {p.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.logo} alt="" loading="lazy" className="size-5 shrink-0 object-contain" />
                ) : (
                  <span className="size-5 shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {p.name}
                  <span className="ml-1.5 text-xs font-normal text-faint">{p.team}</span>
                </span>
                {p.played != null && <span className="text-xs tabular-nums text-faint">{p.played} apps</span>}
                <span className="w-7 text-right font-bold tabular-nums">{p.value}</span>
              </li>
            ))}
          </ol>
        )
      ) : !groups ? (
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
                  <tr key={r.team} className={/aston villa/i.test(r.team) ? "villa-row font-semibold" : has(r.team) ? "font-semibold" : ""}>
                    <td className="py-1.5 pl-1 tabular-nums text-muted">{r.rank}</td>
                    <td className="py-1.5">
                      <span className="flex items-center gap-2">
                        {r.logo && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.logo} alt="" loading="lazy" className="size-5 object-contain" />
                        )}
                        <span className="truncate">{r.short}</span>
                        <button onClick={() => toggle(r.team)} aria-label={has(r.team) ? `Unfollow ${r.team}` : `Follow ${r.team}`} className="ml-auto grid size-6 shrink-0 place-items-center">
                          <Star size={13} className={has(r.team) ? "text-[#ffd60a]" : "text-faint/50"} fill={has(r.team) ? "#ffd60a" : "none"} />
                        </button>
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

const ICON: Record<string, string> = { goal: "⚽", pen: "⚽", own: "⚽", yellow: "🟨", red: "🟥", sub: "🔁" };

function MatchSheet({ sel, onClose }: { sel: { m: Match; league: string } | null; onClose: () => void }) {
  const { has, toggle } = useMyTeams();
  const [d, setD] = useState<MatchDetail | null>(null);
  const [tab, setTab] = useState<"events" | "stats" | "lineups">("events");
  const [subs, setSubs] = useState(false);
  useEffect(() => {
    if (!sel) return;
    let alive = true;
    setD(null);
    setTab("events");
    const load = () =>
      fetch(`/api/match?id=${sel.m.id}&league=${sel.league}`)
        .then((r) => r.json())
        .then((j) => alive && setD(j.error ? { events: [], stats: [], lineups: [], venue: null, attendance: null, referee: null } : j))
        .catch(() => {});
    load();
    const t = sel.m.state === "in" ? setInterval(load, 30_000) : undefined;
    return () => {
      alive = false;
      if (t) clearInterval(t);
    };
  }, [sel]);
  if (!sel) return <Sheet open={false} title="" onClose={onClose}>{null}</Sheet>;
  const { m } = sel;
  const lg = leagueByCode(sel.league);
  const events = (d?.events ?? []).filter((e) => subs || e.kind !== "sub");
  const status = m.state === "pre" ? new Date(m.ko).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ }) : m.status;
  const goals = (side: "home" | "away") => (d?.events ?? []).filter((e) => e.side === side && (e.kind === "goal" || e.kind === "pen" || e.kind === "own"));

  return (
    <Sheet open title={lg?.name ?? "Match"} onClose={onClose}>
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-start gap-3 text-center">
        {(["home", "away"] as const).map((side, i) => {
          const s = m[side];
          const block = (
            <div key={side} className="flex flex-col items-center gap-1.5">
              {s.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logo} alt="" className="size-12 object-contain" />
              ) : (
                <span className="size-12 rounded-full bg-surface-2" />
              )}
              <span className="text-sm font-semibold leading-tight">{s.short}</span>
              <button onClick={() => toggle(s.name)} className={`flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-semibold ${has(s.name) ? "bg-[#ffd60a]/15 text-[#ffd60a]" : "bg-surface-2 text-muted"}`}>
                <Star size={10} fill={has(s.name) ? "currentColor" : "none"} /> {has(s.name) ? "Following" : "Follow"}
              </button>
              <span className="space-y-0.5 text-[11px] leading-tight text-muted">
                {goals(side).map((g, gi) => (
                  <span key={gi} className="block">
                    {g.text.split(" ").slice(-1)[0]} {g.minute}
                    {g.kind === "pen" ? " (p)" : g.kind === "own" ? " (og)" : ""}
                  </span>
                ))}
              </span>
            </div>
          );
          return i === 0 ? (
            [
              block,
              <div key="mid" className="pt-2">
                <p className="text-3xl font-extrabold tabular-nums">{m.state === "pre" ? "v" : `${m.home.score ?? 0} – ${m.away.score ?? 0}`}</p>
                <p className={`mt-1 text-xs font-bold ${m.state === "in" ? "text-[#30d158]" : "text-faint"}`}>{status}</p>
              </div>,
            ]
          ) : (
            block
          );
        })}
      </div>

      <div className="mb-3 flex gap-1.5 rounded-full bg-surface-2 p-1">
        {(["events", "stats", "lineups"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`h-8 flex-1 rounded-full text-[13px] font-semibold ${tab === t ? "bg-ink text-bg" : "text-muted"}`}>
            {t === "events" ? "Timeline" : t === "stats" ? "Stats" : "Line-ups"}
          </button>
        ))}
      </div>

      {!d ? (
        <p className="py-8 text-center text-sm text-muted">Loading…</p>
      ) : tab === "events" ? (
        <>
          {d.events.some((e) => e.kind === "sub") && (
            <label className="mb-2 flex items-center justify-end gap-2 text-xs text-muted">
              <input type="checkbox" checked={subs} onChange={(e) => setSubs(e.target.checked)} /> Show subs
            </label>
          )}
          {!events.length ? (
            <p className="py-6 text-center text-sm text-muted">{m.state === "pre" ? "Not kicked off yet." : "Nothing major yet."}</p>
          ) : (
            <ul className="space-y-1">
              {events.map((e, i) => (
                <li key={i} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm ${e.side === "away" ? "flex-row-reverse text-right" : ""}`}>
                  <span className="w-10 shrink-0 text-xs font-bold tabular-nums text-faint">{e.minute}</span>
                  <span className="shrink-0">{ICON[e.kind]}</span>
                  <span className={`min-w-0 flex-1 truncate ${e.kind === "sub" ? "text-muted" : "font-medium"}`}>
                    {e.text}
                    {e.kind === "pen" ? " (pen)" : e.kind === "own" ? " (og)" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : tab === "stats" ? (
        !d.stats.length ? (
          <p className="py-6 text-center text-sm text-muted">No stats yet.</p>
        ) : (
          <ul className="space-y-3">
            {d.stats.map((s) => {
              const h = parseFloat(s.home) || 0;
              const a = parseFloat(s.away) || 0;
              const pct = h + a ? (h / (h + a)) * 100 : 50;
              return (
                <li key={s.label}>
                  <div className="mb-1 flex text-sm">
                    <span className="w-12 font-semibold tabular-nums">{s.home}</span>
                    <span className="flex-1 text-center text-xs text-muted">{s.label}</span>
                    <span className="w-12 text-right font-semibold tabular-nums">{s.away}</span>
                  </div>
                  <div className="flex h-1.5 gap-1">
                    <span className="rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    <span className="flex-1 rounded-full bg-surface-2" />
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : !d.lineups.length ? (
        <p className="py-6 text-center text-sm text-muted">Line-ups usually appear about an hour before kick-off.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {(["home", "away"] as const).map((side) => {
            const lu = d.lineups.find((x) => x.side === side);
            return (
              <div key={side} className="min-w-0">
                <p className="mb-1 text-xs font-bold text-faint">
                  {m[side].short}
                  {lu?.formation ? ` · ${lu.formation}` : ""}
                </p>
                <ul className="space-y-0.5 text-[13px]">
                  {(lu?.starters ?? []).map((p) => (
                    <li key={p.name} className="flex gap-1.5 truncate">
                      <span className="w-5 shrink-0 text-right tabular-nums text-faint">{p.num}</span>
                      <span className="truncate">{p.name}</span>
                    </li>
                  ))}
                </ul>
                {!!lu?.subs.length && <p className="mt-2 text-[11px] leading-snug text-muted">Subs: {lu.subs.join(", ")}</p>}
              </div>
            );
          })}
        </div>
      )}

      {d && (d.venue || d.attendance || d.referee) && (
        <p className="mt-4 text-center text-[11px] text-faint">
          {[d.venue, d.attendance ? `${d.attendance.toLocaleString("en-GB")} crowd` : null, d.referee ? `Ref: ${d.referee}` : null].filter(Boolean).join(" · ")}
        </p>
      )}
    </Sheet>
  );
}
