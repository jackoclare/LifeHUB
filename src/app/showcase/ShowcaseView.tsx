"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Pause, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { NextMatch } from "@/components/sport/SportWidgets";
import { useTeams } from "@/lib/football";
import { hubSections, hubs, sections } from "@/lib/nav";
import { useFavTeams, usePrefs, type Habit } from "@/lib/prefs";
import { describe, usePlace, useWeather } from "@/lib/weather";

/* =====================================================================
   Show off mode — a full-screen, story-style tour of LifeHub.
   Tap right / left (or arrow keys, or swipe) to move, hold to pause.
   ===================================================================== */

type Slide = { id: string; secs: number; color: string; render: () => React.ReactNode };

export function ShowcaseView() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const startX = useRef<number | null>(null);

  const slides: Slide[] = [
    { id: "intro", secs: 5, color: "#00e5ff", render: () => <Intro /> },
    { id: "now", secs: 6, color: "#2f9bff", render: () => <RightNow /> },
    { id: "wall", secs: 6, color: "#7c6cff", render: () => <Wall /> },
    { id: "ai", secs: 8, color: "#00e5ff", render: () => <AssistantDemo /> },
    { id: "teams", secs: 6, color: "#b15cff", render: () => <Teams /> },
    { id: "stats", secs: 6, color: "#00f5a0", render: () => <Stats /> },
    { id: "outro", secs: 30, color: "#00e5ff", render: () => <Outro onReplay={() => { setDone(false); setI(0); }} /> },
  ];
  const last = slides.length - 1;

  const next = useCallback(() => {
    if (i >= last) setDone(true);
    else setI(i + 1);
  }, [i, last]);
  const prev = useCallback(() => {
    setDone(false);
    setI((n) => Math.max(0, n - 1));
  }, []);
  const exit = useCallback(() => router.push("/"), [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, exit]);

  // Keep the screen awake while showing it off
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
      lock?.release().catch(() => {});
    };
  }, []);

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    startX.current = e.clientX;
    held.current = false;
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 260);
  };
  const onUp = (e: React.PointerEvent) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (held.current) {
      held.current = false;
      setPaused(false);
      return;
    }
    if (Math.abs(dx) > 50) return dx < 0 ? next() : prev();
    if (e.clientX < window.innerWidth * 0.3) prev();
    else next();
  };

  const s = slides[i];
  return (
    <div
      className="showcase fixed inset-0 z-[70] select-none overflow-hidden bg-black text-white"
      style={{ "--slide": s.color } as React.CSSProperties}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => holdTimer.current && clearTimeout(holdTimer.current)}
    >
      <div className="showcase-bg" aria-hidden />
      <div className="showcase-grid" aria-hidden />

      {/* story progress bars */}
      <div className="pt-safe absolute inset-x-0 top-0 z-20 px-3">
        <div className="flex gap-1.5 pt-3">
          {slides.map((sl, n) => (
            <span key={sl.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
              <span
                key={n === i ? `on-${i}` : `off-${n}`}
                className={`block h-full rounded-full bg-white ${n === i && !done ? "story-fill" : ""}`}
                style={{
                  width: n < i || (n === i && done) ? "100%" : n === i ? undefined : "0%",
                  animationDuration: `${sl.secs}s`,
                  animationPlayState: paused ? "paused" : "running",
                }}
                onAnimationEnd={n === i ? next : undefined}
              />
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-bold">
            <span className="grid size-7 place-items-center rounded-lg text-xs font-extrabold text-white" style={{ background: "linear-gradient(160deg, #0a84ff, #5e5ce6)" }}>
              L
            </span>
            LifeHub
          </span>
          <span className="flex gap-2">
            <button onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"} className="grid size-9 place-items-center rounded-full bg-white/10 backdrop-blur">
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <button onClick={exit} aria-label="Close show off mode" className="grid size-9 place-items-center rounded-full bg-white/10 backdrop-blur">
              <X size={18} />
            </button>
          </span>
        </div>
      </div>

      <div key={s.id} className="showcase-slide relative z-10 flex h-full flex-col items-center justify-center px-6 pb-16 pt-24 text-center">
        {s.render()}
      </div>

      <p className="pb-safe pointer-events-none absolute inset-x-0 bottom-3 z-20 text-center text-[11px] text-white/40">Tap to go on · hold to pause · swipe back</p>
    </div>
  );
}

/* ---------- helpers ---------- */

function useCountUp(target: number, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="sc-in mb-3 text-xs font-bold uppercase tracking-[0.3em] text-[var(--slide)]">{children}</p>;
}

function Title({ children }: { children: React.ReactNode }) {
  return <h2 className="sc-in sc-d1 font-display text-[2.4rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">{children}</h2>;
}

/* ---------- slides ---------- */

function Intro() {
  const n = useCountUp(sections.filter((s) => s.group !== "App").length, 1600);
  return (
    <>
      <div className="sc-pop mb-6">
        <Mascot size={110} title="LifeHub mascot" />
      </div>
      <Kicker>Meet</Kicker>
      <h1 className="sc-in sc-d1 showcase-wordmark font-display text-[4.2rem] font-black leading-none tracking-tighter sm:text-8xl">LifeHub</h1>
      <p className="sc-in sc-d2 mt-5 max-w-sm text-lg text-white/70">
        Jack&apos;s whole life in one app — <span className="font-bold text-white">{n} features</span>, built from scratch.
      </p>
    </>
  );
}

function RightNow() {
  const { place } = usePlace();
  const { data } = useWeather(place);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const temp = useCountUp(data ? Math.round(data.current.temp) : 0, 1200);
  const sky = data ? describe(data.current.code).label : null;
  return (
    <>
      <Kicker>Live, right now</Kicker>
      <p className="sc-in sc-d1 font-display text-[5.5rem] font-extralight leading-none tabular-nums tracking-tight sm:text-9xl" suppressHydrationWarning>
        {now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "--:--"}
        <span className="text-[0.35em] text-white/40">{now ? `:${String(now.getSeconds()).padStart(2, "0")}` : ""}</span>
      </p>
      <p className="sc-in sc-d2 mt-2 text-white/60" suppressHydrationWarning>
        {now?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
      </p>
      {data && (
        <div className="sc-in sc-d3 sc-glass mt-8 flex items-center gap-5 rounded-3xl px-6 py-4">
          <span className="font-display text-5xl font-bold tabular-nums">{temp}°</span>
          <span className="text-left">
            <span className="block font-semibold">{sky}</span>
            <span className="block text-sm text-white/60">
              {place?.name} · H {Math.round(data.daily[0]?.max ?? 0)}° L {Math.round(data.daily[0]?.min ?? 0)}°
            </span>
          </span>
        </div>
      )}
      <p className="sc-in sc-d4 mt-6 max-w-xs text-sm text-white/50">Weather, Met Office warnings, bins, bills and alerts — all pushed to my phone.</p>
    </>
  );
}

function Wall() {
  const items = hubs.flatMap((h) => hubSections(h.id));
  return (
    <>
      <Kicker>Everything in one place</Kicker>
      <Title>
        {items.length} apps.
        <br />
        <span className="text-neon">One home screen.</span>
      </Title>
      <div className="mt-8 grid grid-cols-6 gap-2.5 sm:grid-cols-9 sm:gap-3">
        {items.map((s, n) => {
          const Icon = s.icon;
          return (
            <span key={s.href} className="wall-icon grid size-11 place-items-center rounded-[0.85rem] sm:size-14" style={{ "--tile": s.color, "--n": n } as React.CSSProperties} title={s.label}>
              <Icon size={20} strokeWidth={2.1} />
            </span>
          );
        })}
      </div>
    </>
  );
}

const DEMO = [
  { say: "Add milk and bread to the shopping", did: "Added 2 items to Shopping" },
  { say: "Remind me about Mum's birthday on the 14th", did: "Birthday saved · reminder set" },
  { say: "I've parked for 2 hours", did: "Parking timer started · 2h" },
];

function AssistantDemo() {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (step >= DEMO.length) return;
    const line = DEMO[step].say;
    let k = 0;
    setTyped("");
    const t = setInterval(() => {
      k += 1;
      setTyped(line.slice(0, k));
      if (k >= line.length) {
        clearInterval(t);
        setTimeout(() => setStep((s) => s + 1), 750);
      }
    }, 28);
    return () => clearInterval(t);
  }, [step]);
  return (
    <>
      <Kicker>Just say it</Kicker>
      <Title>
        An assistant that
        <br />
        <span className="text-neon">actually does things.</span>
      </Title>
      <div className="mt-8 w-full max-w-md space-y-3 text-left">
        {DEMO.slice(0, Math.min(step + 1, DEMO.length)).map((d, n) => (
          <div key={n} className="space-y-2">
            <p className="sc-bubble ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-[0.95rem] font-medium text-black">
              {n === step ? typed : d.say}
              {n === step && <span className="caret" />}
            </p>
            {n < step && (
              <p className="sc-receipt flex w-fit items-center gap-2 rounded-2xl rounded-bl-md px-3.5 py-2 text-sm font-semibold">
                <Check size={15} className="text-[#00f5a0]" /> {d.did}
              </p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function Teams() {
  const fav = useFavTeams();
  const { data } = useTeams(fav);
  const team = fav.map((t) => data[t.id]).find((d) => d && d.next.length);
  return (
    <>
      <Kicker>Up the Villa</Kicker>
      <Title>
        Live scores,
        <br />
        <span className="text-neon">lineups & goal alerts.</span>
      </Title>
      <div className="sc-in sc-d3 sc-glass mt-8 w-full max-w-sm rounded-3xl p-4 text-white" onPointerDown={(e) => e.stopPropagation()}>
        {team ? <NextMatch data={team} /> : <p className="py-6 text-sm text-white/60">Loading the next match…</p>}
      </div>
      <p className="sc-in sc-d4 mt-5 text-sm text-white/50">Matchday mode turns the home screen into a live scoreboard.</p>
    </>
  );
}

function streak(h: Habit) {
  const days = new Set(h.done);
  const d = new Date();
  const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  if (!days.has(iso(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(iso(d))) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function Stats() {
  const prefs = usePrefs();
  const weekAgo = Date.now() - 7 * 864e5;
  const km = (prefs.activities ?? []).filter((a) => new Date(a.start).getTime() > weekAgo).reduce((t, a) => t + a.km, 0);
  const best = Math.max(0, ...(prefs.habits ?? []).map(streak));
  // My own numbers first; anything still at zero is swapped for a fact about the app
  const mine = [
    { label: "best habit streak", value: best, suffix: " days", color: "#ff9f0a" },
    { label: "quiz streak", value: prefs.quiz?.streak ?? 0, suffix: " days", color: "#b15cff" },
    { label: "walked & run this week", value: Math.round(km), suffix: " km", color: "#00f5a0" },
    { label: "birthdays remembered", value: prefs.birthdays?.length ?? 0, suffix: "", color: "#2f9bff" },
  ].filter((t) => t.value > 0);
  const facts = [
    { label: "features in one app", value: sections.filter((x) => x.group !== "App").length, suffix: "", color: "#00e5ff" },
    { label: "alert checks every day", value: 96, suffix: "", color: "#ff9f0a" },
    { label: "things the AI can do for me", value: 13, suffix: "", color: "#b15cff" },
    { label: "monthly running cost", value: 0, suffix: "", color: "#00f5a0", text: "£0" },
  ];
  const tiles = [...mine, ...facts].slice(0, 4);
  return (
    <>
      <Kicker>Keeping score</Kicker>
      <Title>
        My life,
        <br />
        <span className="text-neon">by the numbers.</span>
      </Title>
      <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-3">
        {tiles.map((t, n) => (
          <StatTile key={t.label} {...t} n={n} />
        ))}
      </div>
    </>
  );
}

function StatTile({ label, value, suffix, color, n, text }: { label: string; value: number; suffix: string; color: string; n: number; text?: string }) {
  const v = useCountUp(Math.round(value), 1300 + n * 150);
  return (
    <div className="sc-in sc-glass rounded-3xl p-4 text-left" style={{ animationDelay: `${0.25 + n * 0.1}s`, boxShadow: `inset 0 0 0 1px ${color}55, 0 0 40px -18px ${color}` }}>
      <p className="font-display text-4xl font-extrabold tabular-nums" style={{ color }}>
        {text ?? v}
        <span className="text-lg font-bold">{suffix}</span>
      </p>
      <p className="mt-1 text-xs font-medium text-white/60">{label}</p>
    </div>
  );
}

function Outro({ onReplay }: { onReplay: () => void }) {
  return (
    <>
      <div className="sc-pop mb-5">
        <Mascot size={96} mood="happy" />
      </div>
      <Kicker>Built for one person</Kicker>
      <Title>
        That&apos;s <span className="text-neon">LifeHub.</span>
      </Title>
      <p className="sc-in sc-d2 mt-4 max-w-sm text-white/60">Calendar, money, car, sport, health and an AI that runs it all. Have a go.</p>
      <div className="sc-in sc-d3 mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/menu" className="sc-cta flex h-12 items-center gap-2 rounded-full px-6 font-bold text-black">
          <Sparkles size={17} /> Have a look round <ArrowRight size={17} />
        </Link>
        <button onClick={onReplay} className="flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 font-semibold backdrop-blur">
          <RotateCcw size={16} /> Replay
        </button>
      </div>
    </>
  );
}
