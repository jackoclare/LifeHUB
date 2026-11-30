"use client";

import { Share2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { VillaData, VillaGame } from "@/app/api/villa/route";
import { createClient } from "@/lib/supabase/client";
import { usePrefs } from "@/lib/prefs";

/** Monthly recap — "your month in LifeHub": Villa, habits, walks, plans, quiz. Shareable as text. */

const monthKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
const monthName = (key: string) => new Date(`${key}-15T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const lastDay = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

export function RecapView() {
  const now = new Date();
  // Default: last month during the first week of a month, otherwise this month so far
  const thisKey = monthKey(now);
  const prevKey = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 15));
  const [key, setKey] = useState(now.getDate() <= 7 ? prevKey : thisKey);
  const prefs = usePrefs();
  const [villa, setVilla] = useState<VillaData | null>(null);
  const [db, setDb] = useState<{ events: number; steps: number; meals: number } | null>(null);

  useEffect(() => {
    fetch("/api/villa")
      .then((r) => r.json())
      .then(setVilla)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const sb = createClient();
    const from = `${key}-01`;
    const to = lastDay(key);
    setDb(null);
    Promise.all([
      sb.from("calendar_events").select("id", { count: "exact", head: true }).gte("event_date", from).lte("event_date", to).neq("kind", "bill"),
      sb.from("health_daily").select("steps").gte("day", from).lte("day", to),
      sb.from("meal_plan").select("id", { count: "exact", head: true }).gte("day", from).lte("day", to),
    ]).then(([e, h, m]) =>
      setDb({
        events: e.count ?? 0,
        steps: ((h.data ?? []) as { steps: number | null }[]).reduce((t, r) => t + Number(r.steps ?? 0), 0),
        meals: m.count ?? 0,
      }),
    );
  }, [key]);

  const stats = useMemo(() => {
    const inMonth = (iso: string) => iso.slice(0, 7) === key;
    const games: VillaGame[] = (villa?.results ?? []).filter((g) => inMonth(new Date(g.date).toISOString()));
    const w = games.filter((g) => g.res === "W").length;
    const d = games.filter((g) => g.res === "D").length;
    const l = games.filter((g) => g.res === "L").length;
    const gf = games.reduce((t, g) => t + (g.us ?? 0), 0);
    const ga = games.reduce((t, g) => t + (g.them ?? 0), 0);
    const best = [...games].sort((a, b) => (b.us ?? 0) - (b.them ?? 0) - ((a.us ?? 0) - (a.them ?? 0)))[0];

    const ticks = (prefs.habits ?? []).flatMap((h) => h.done.filter(inMonth).map(() => h.name));
    const topHabit = Object.entries(ticks.reduce<Record<string, number>>((m, n) => ((m[n] = (m[n] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1])[0];
    const acts = (prefs.activities ?? []).filter((a) => inMonth(a.start.slice(0, 10)));
    const km = acts.reduce((t, a) => t + a.km, 0);
    const bdays = (prefs.birthdays ?? []).filter((b) => b.date.slice(0, 2) === key.slice(5, 7));
    return { games, w, d, l, gf, ga, best, ticks: ticks.length, topHabit, acts: acts.length, km, bdays, quizBest: prefs.quiz?.best ?? 0 };
  }, [villa, prefs, key]);

  const share = async () => {
    const lines = [
      `My ${monthName(key)} in LifeHub 🦁`,
      stats.games.length ? `⚽ Villa: W${stats.w} D${stats.d} L${stats.l} · ${stats.gf} scored, ${stats.ga} conceded` : null,
      stats.best ? `🏆 Best result: ${stats.best.home ? "v" : "at"} ${stats.best.opp} ${stats.best.us}–${stats.best.them}` : null,
      stats.ticks ? `✅ ${stats.ticks} habit ticks${stats.topHabit ? ` (top: ${stats.topHabit[0]})` : ""}` : null,
      stats.acts ? `👟 ${stats.acts} walks/runs · ${stats.km.toFixed(1)} km` : null,
      db?.steps ? `🚶 ${db.steps.toLocaleString("en-GB")} steps` : null,
      db?.events ? `📅 ${db.events} things on the calendar` : null,
    ].filter(Boolean);
    const text = lines.join("\n");
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      /* cancelled */
    }
  };

  const tiles: { label: string; value: string; sub?: string; color: string }[] = [
    { label: "Villa", value: stats.games.length ? `${stats.w}W ${stats.d}D ${stats.l}L` : "—", sub: stats.games.length ? `${stats.gf} scored · ${stats.ga} conceded` : "No games this month", color: "#95BFE5" },
    { label: "Best result", value: stats.best ? `${stats.best.us}–${stats.best.them}` : "—", sub: stats.best ? `${stats.best.home ? "v" : "at"} ${stats.best.opp}` : undefined, color: "#30d158" },
    { label: "Habit ticks", value: String(stats.ticks), sub: stats.topHabit ? `Most: ${stats.topHabit[0]} (${stats.topHabit[1]})` : "Start one on Habits", color: "#ff9f0a" },
    { label: "Walks & runs", value: String(stats.acts), sub: stats.acts ? `${stats.km.toFixed(1)} km` : "Try Walk & run", color: "#64d2ff" },
    { label: "Steps", value: db ? (db.steps ? db.steps.toLocaleString("en-GB") : "—") : "…", sub: db && !db.steps ? "Link Apple Health to count these" : undefined, color: "#bf5af2" },
    { label: "Plans", value: db ? String(db.events) : "…", sub: "on the calendar", color: "#0a84ff" },
    { label: "Meals planned", value: db ? String(db.meals) : "…", color: "#ff453a" },
    { label: "Birthdays", value: String(stats.bdays.length), sub: stats.bdays.map((b) => b.name).join(", ") || undefined, color: "#ffd60a" },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex gap-2">
        {[prevKey, thisKey].map((k) => (
          <button key={k} onClick={() => setKey(k)} className={`h-9 rounded-full px-4 text-sm font-semibold ${key === k ? "bg-ink text-bg" : "bg-surface-2 text-muted"}`}>
            {k === thisKey ? `${monthName(k).split(" ")[0]} so far` : monthName(k).split(" ")[0]}
          </button>
        ))}
      </div>

      <section className="recap-hero mb-4 overflow-hidden rounded-[1.8rem] p-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Your month</p>
        <h2 className="mt-1 text-3xl font-extrabold text-white">{monthName(key)}</h2>
        <p className="mt-2 text-sm text-white/80">
          {stats.games.length ? `Villa went ${stats.w}-${stats.d}-${stats.l}` : "A quiet month for Villa"}
          {stats.ticks ? `, you ticked off ${stats.ticks} habits` : ""}
          {stats.acts ? ` and got out for ${stats.acts} walk${stats.acts === 1 ? "" : "s"}` : ""}.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-faint">{t.label}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: t.color }}>
              {t.value}
            </p>
            {t.sub && <p className="mt-0.5 truncate text-xs text-muted">{t.sub}</p>}
          </div>
        ))}
      </div>

      {stats.games.length > 0 && (
        <section className="card mt-4 p-4">
          <p className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-faint">Villa results</p>
          <ul className="space-y-1.5 text-sm">
            {stats.games.map((g) => (
              <li key={g.id} className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full text-[11px] font-extrabold text-white" style={{ background: g.res === "W" ? "#30d158" : g.res === "L" ? "#ff453a" : "#8e8e93" }}>
                  {g.res}
                </span>
                <span className="flex-1 truncate">
                  {g.home ? "v" : "at"} {g.opp}
                </span>
                <span className="font-bold tabular-nums">
                  {g.us}–{g.them}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button onClick={share} className="btn btn-primary mt-5 w-full">
        <Share2 size={16} /> Share my month
      </button>
    </div>
  );
}
