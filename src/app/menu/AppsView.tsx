"use client";

import Link from "next/link";
import { ArrowRight, Check, Pencil, Presentation, Search, Star, X } from "lucide-react";
import { useState } from "react";
import { hubSections, hubs, searchSections, sections, type Section } from "@/lib/nav";
import { togglePin, useNavMemory } from "@/lib/recents";

/** Every page in LifeHub as an app icon, grouped by hub — with instant search, pins and recents. */
export function AppsView() {
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(false);
  const { pins, recent, isPinned } = useNavMemory();
  const results = q.trim() ? searchSections(q) : null;
  const count = sections.filter((s) => s.group !== "App").length;

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-accent">{count} apps · 8 hubs</p>
          <h1 className="large-title">Everything</h1>
        </div>
        <button
          onClick={() => setEditing((e) => !e)}
          className={`flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-all active:scale-95 ${editing ? "bg-accent text-black" : "bg-surface-2 text-muted hover:text-ink"}`}
        >
          {editing ? <Check size={15} /> : <Pencil size={14} />} {editing ? "Done" : "Pins"}
        </button>
      </div>

      {/* Instant search */}
      <label className="search-pill mb-6 flex h-13 items-center gap-3 rounded-2xl px-4">
        <Search size={19} className="shrink-0 text-accent" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find anything — “bins”, “petrol”, “Villa”…"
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

      {results ? (
        results.length ? (
          <ul className="stagger space-y-2">
            {results.map((s, i) => (
              <li key={s.href} style={{ "--i": i } as React.CSSProperties}>
                <Link href={s.href} className="app-row card flex items-center gap-3 p-3" style={{ "--tile": s.color } as React.CSSProperties}>
                  <AppIcon s={s} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.label}</span>
                    <span className="block truncate text-xs text-muted">
                      {s.group} · {s.blurb}
                    </span>
                  </span>
                  <ArrowRight size={16} className="text-faint" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card p-8 text-center text-sm text-muted">Nothing called “{q}”. Try another word, or ask the assistant.</p>
        )
      ) : (
        <>
          {/* Show off */}
          <Link href="/showcase" className="showcase-banner neon-ring relative mb-7 flex items-center gap-4 overflow-hidden rounded-[1.6rem] p-4 sm:p-5">
            <span className="showcase-banner-icon grid size-12 shrink-0 place-items-center rounded-2xl">
              <Presentation size={22} />
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block text-[1.05rem] font-bold">Show someone LifeHub</span>
              <span className="block text-sm text-muted">A slick full-screen tour with your live info — hand them the phone.</span>
            </span>
            <ArrowRight size={20} className="relative shrink-0 text-accent" />
          </Link>

          {pins.length > 0 && <Row title="Pinned" items={pins} editing={editing} isPinned={isPinned} star />}
          {recent.length > 0 && <Row title="Recently opened" items={recent.slice(0, 6)} editing={editing} isPinned={isPinned} />}

          <div className="space-y-8">
            {hubs.map((h) => {
              const parts = hubSections(h.id);
              const Icon = h.icon;
              return (
                <section key={h.id} style={{ "--tile": h.color } as React.CSSProperties}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="hub-badge grid size-9 place-items-center rounded-xl">
                      <Icon size={17} strokeWidth={2.3} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg font-bold leading-tight tracking-tight">{h.id}</h2>
                      <p className="truncate text-xs text-muted">{h.tagline}</p>
                    </div>
                  </div>
                  <AppGrid items={parts} editing={editing} isPinned={isPinned} />
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

function Row({ title, items, editing, isPinned, star }: { title: string; items: Section[]; editing: boolean; isPinned: (h: string) => boolean; star?: boolean }) {
  return (
    <section className="mb-7">
      <h2 className="mb-3 flex items-center gap-1.5 text-[0.75rem] font-bold uppercase tracking-[0.14em] text-faint">
        {star && <Star size={12} fill="currentColor" className="text-[#ffd60a]" />} {title}
      </h2>
      <AppGrid items={items} editing={editing} isPinned={isPinned} />
    </section>
  );
}

function AppGrid({ items, editing, isPinned }: { items: Section[]; editing: boolean; isPinned: (h: string) => boolean }) {
  return (
    <div className="stagger grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6 lg:grid-cols-8">
      {items.map((s, i) => (
        <div key={s.href} className="relative" style={{ "--i": i } as React.CSSProperties}>
          <Link href={s.href} className="app-tile flex flex-col items-center gap-1.5" style={{ "--tile": s.color } as React.CSSProperties} aria-label={s.label}>
            <AppIcon s={s} />
            <span className="w-full truncate text-center text-[0.72rem] font-medium text-muted">{s.short ?? s.label}</span>
          </Link>
          {editing && s.href !== "/" && (
            <button
              onClick={() => togglePin(s.href)}
              aria-label={isPinned(s.href) ? `Unpin ${s.label}` : `Pin ${s.label}`}
              className={`pin-toggle absolute -top-1 right-1 grid size-6 place-items-center rounded-full ${isPinned(s.href) ? "bg-[#ffd60a] text-black" : "bg-surface-2 text-muted"}`}
            >
              <Star size={12} fill={isPinned(s.href) ? "currentColor" : "none"} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function AppIcon({ s, size = "lg" }: { s: Section; size?: "lg" | "sm" }) {
  const Icon = s.icon;
  return (
    <span className={`app-icon grid place-items-center ${size === "lg" ? "size-[3.6rem] rounded-[1.15rem]" : "size-11 rounded-[0.9rem]"}`} style={{ "--tile": s.color } as React.CSSProperties}>
      <Icon size={size === "lg" ? 25 : 20} strokeWidth={2.1} />
    </span>
  );
}
