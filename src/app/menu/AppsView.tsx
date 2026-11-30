"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight, Presentation, Search, Smartphone, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAlerts } from "@/app/alerts/AlertsView";
import { hubSections, hubs, searchSections, sections, type Hub, type Section } from "@/lib/nav";
import { togglePin, useNavMemory } from "@/lib/recents";

const OPEN_KEY = "mlh.apps.open.v1";

/**
 * "Apps" — a clean list of hubs you tap to drop down, instead of a wall of icons.
 * Sticky search, favourites as chips, live red counts where something needs you (from Alerts).
 */
export function AppsView() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Hub[]>([]);
  const { pins, isPinned } = useNavMemory();
  const alerts = useAlerts();
  const results = q.trim() ? searchSections(q) : null;
  const count = sections.filter((s) => s.group !== "App").length;

  // Remember which drop-downs were open
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "[]");
      if (Array.isArray(v)) setOpen(v);
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = (h: Hub) =>
    setOpen((o) => {
      const next = o.includes(h) ? o.filter((x) => x !== h) : [...o, h];
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  // Live counts: how many alerts point at each page
  const badges = useMemo(() => {
    const m: Record<string, number> = {};
    for (const a of alerts) {
      const base = "/" + (a.href.split("/")[1] ?? "");
      m[base] = (m[base] ?? 0) + 1;
    }
    return m;
  }, [alerts]);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[2.3rem] font-extrabold leading-none tracking-tight">Apps</h1>
      <p className="mt-2 text-sm text-muted">{count} apps in 8 groups — tap one to open it.</p>

      {/* Sticky search */}
      <div className="apps-search sticky top-14 z-20 -mx-4 mb-5 mt-4 px-4 py-2 lg:top-0">
        <label className="flex h-12 items-center gap-3 rounded-2xl bg-surface px-4">
          <Search size={18} className="shrink-0 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search — “bins”, “petrol”, “Villa”…"
            className="h-12 min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-faint"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear search" className="grid size-7 place-items-center rounded-full bg-surface-2 text-muted">
              <X size={14} />
            </button>
          )}
        </label>
      </div>

      {results ? (
        <div className="overflow-hidden rounded-[1.5rem] bg-surface">
          {results.length ? results.map((s) => <Row key={s.href} s={s} badge={badges[s.href]} pinned={isPinned(s.href)} showHub />) : <p className="p-8 text-center text-sm text-muted">No app called &ldquo;{q}&rdquo;.</p>}
        </div>
      ) : (
        <>
          {/* Favourites */}
          {pins.length > 0 && (
            <section className="mb-6">
              <p className="apps-label mb-2.5">
                <Star size={11} fill="currentColor" className="text-[#ffd60a]" /> Favourites
              </p>
              <div className="flex flex-wrap gap-2">
                {pins.map((s) => {
                  const Icon = s.icon;
                  return (
                    <Link key={s.href} href={s.href} className="relative flex h-10 items-center gap-2 rounded-full bg-surface pl-1.5 pr-4 text-sm font-semibold transition-transform active:scale-95">
                      <span className="grid size-7 place-items-center rounded-full text-white" style={{ background: s.color }}>
                        <Icon size={14} strokeWidth={2.4} />
                      </span>
                      {s.short ?? s.label}
                      {!!badges[s.href] && <span className="ml-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#ff453a] px-1 text-[11px] font-bold text-white">{badges[s.href]}</span>}
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Drop-down groups */}
          <div className="space-y-2.5">
            {hubs.map((h) => {
              const parts = hubSections(h.id);
              const isOpen = open.includes(h.id);
              const Icon = h.icon;
              const hubBadges = parts.reduce((n, p) => n + (badges[p.href] ?? 0), 0);
              return (
                <section key={h.id} className={`hub-drop overflow-hidden rounded-[1.5rem] bg-surface ${isOpen ? "hub-drop-open" : ""}`} style={{ "--tile": h.color } as React.CSSProperties}>
                  <button onClick={() => toggle(h.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left active:bg-surface-2">
                    <span className="grid size-11 shrink-0 place-items-center rounded-[0.9rem] text-white" style={{ background: h.color }}>
                      <Icon size={20} strokeWidth={2.3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[1.02rem] font-bold leading-tight">{h.id}</span>
                      <span className="block truncate text-xs text-muted">{h.tagline}</span>
                    </span>
                    {hubBadges > 0 ? (
                      <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#ff453a] px-1.5 text-xs font-bold text-white">{hubBadges}</span>
                    ) : (
                      <span className="text-xs font-medium text-faint">{parts.length}</span>
                    )}
                    <ChevronDown size={18} className={`shrink-0 text-faint transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  <div className={`side-drawer ${isOpen ? "side-drawer-open" : ""}`}>
                    <div>
                      <div className="border-t border-line">
                        {parts.map((s) => (
                          <Row key={s.href} s={s} badge={badges[s.href]} pinned={isPinned(s.href)} />
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          <Link href="/widget" className="mt-5 flex items-center gap-3.5 rounded-[1.5rem] bg-surface px-4 py-3.5 active:bg-surface-2">
            <span className="grid size-11 place-items-center rounded-[0.9rem] bg-[#670E36] text-[#95BFE5]">
              <Smartphone size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Home Screen widget</span>
              <span className="block truncate text-xs text-muted">Villa, weather and your day without opening the app</span>
            </span>
            <ChevronRight size={18} className="text-faint" />
          </Link>
          <Link href="/showcase" className="mt-2.5 flex items-center gap-3.5 rounded-[1.5rem] bg-surface px-4 py-3.5 active:bg-surface-2">
            <span className="grid size-11 place-items-center rounded-[0.9rem] bg-accent text-white">
              <Presentation size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Show someone LifeHub</span>
              <span className="block truncate text-xs text-muted">Full-screen tour with your live info</span>
            </span>
            <ChevronRight size={18} className="text-faint" />
          </Link>
        </>
      )}
    </div>
  );
}

/** One page inside a group: name + what it does, live count, star to favourite. */
function Row({ s, badge, pinned, showHub }: { s: Section; badge?: number; pinned: boolean; showHub?: boolean }) {
  const Icon = s.icon;
  return (
    <div className="flex items-center border-b border-line last:border-0">
      <Link href={s.href} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-5 pr-2 active:bg-surface-2">
        <Icon size={18} strokeWidth={2.2} className="shrink-0" style={{ color: s.color }} />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.95rem] font-semibold">{s.label}</span>
          <span className="block truncate text-xs text-muted">{showHub ? `${s.group} · ` : ""}{s.blurb}</span>
        </span>
        {!!badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#ff453a] px-1 text-[11px] font-bold text-white">{badge}</span>}
        <ChevronRight size={16} className="shrink-0 text-faint" />
      </Link>
      {s.href !== "/" && (
        <button onClick={() => togglePin(s.href)} aria-label={pinned ? `Remove ${s.label} from favourites` : `Add ${s.label} to favourites`} className={`grid size-11 shrink-0 place-items-center ${pinned ? "text-[#ffd60a]" : "text-faint/60 hover:text-faint"}`}>
          <Star size={15} fill={pinned ? "currentColor" : "none"} />
        </button>
      )}
    </div>
  );
}
