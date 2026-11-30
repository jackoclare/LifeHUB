"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, CircleParking, CornerDownLeft, Footprints, Moon, Presentation, Search, Sparkles, Star, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { searchSections, sections, type Section } from "@/lib/nav";
import { togglePin, useNavMemory } from "@/lib/recents";
import { applyTheme } from "@/components/ThemeToggle";

type Item =
  | { kind: "page"; s: Section; hint?: string }
  | { kind: "action"; id: string; label: string; sub: string; icon: LucideIcon; color: string; run: () => void };

/** Spotlight-style search: ⌘K / Ctrl+K / "/" anywhere, or the search buttons. Finds any page or runs a quick action. */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { recent, pins, isPinned } = useNavMemory();

  useEffect(() => {
    const onOpen = (e: Event) => {
      const preset = (e as CustomEvent<string | undefined>).detail;
      setQ(preset ?? "");
      setSel(0);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        setQ("");
        setSel(0);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("lifehub-search", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("lifehub-search", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    document.documentElement.classList.add("palette-open");
    return () => {
      clearTimeout(t);
      document.documentElement.classList.remove("palette-open");
    };
  }, [open]);

  const close = () => setOpen(false);
  const go = (href: string) => {
    close();
    router.push(href);
  };

  const actions = useMemo<Item[]>(
    () => [
      { kind: "action", id: "ask", label: q.trim() ? `Ask the assistant: “${q.trim()}”` : "Ask the assistant", sub: "Add to your calendar, lists, reminders — or ask anything", icon: Sparkles, color: "var(--accent)", run: () => { close(); window.dispatchEvent(new CustomEvent("lifehub-assistant", { detail: q.trim() || undefined })); } },
      { kind: "action", id: "run", label: "Start a walk or run", sub: "GPS tracking with route and pace", icon: Footprints, color: "var(--c-health)", run: () => go("/move?start=run") },
      { kind: "action", id: "park", label: "I've just parked", sub: "Start the parking timer", icon: CircleParking, color: "var(--c-discover)", run: () => go("/parking") },
      { kind: "action", id: "show", label: "Show off mode", sub: "Full-screen tour for showing people", icon: Presentation, color: "var(--c-sport)", run: () => go("/showcase") },
      {
        kind: "action", id: "theme", label: "Switch light / dark", sub: "Change the look", icon: Moon, color: "var(--c-tv)",
        run: () => { applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); close(); },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q],
  );

  const groups = useMemo<{ title: string; items: Item[] }[]>(() => {
    const query = q.trim();
    if (!query) {
      const recentItems = recent.slice(0, 5).map((s) => ({ kind: "page" as const, s, hint: "Recent" }));
      return [
        { title: "Recent", items: recentItems },
        { title: "Quick actions", items: actions },
      ].filter((g) => g.items.length);
    }
    const pages = searchSections(query).slice(0, 8).map((s) => ({ kind: "page" as const, s }));
    const lower = query.toLowerCase();
    const acts = actions.filter((a) => a.kind === "action" && (a.id === "ask" || a.label.toLowerCase().includes(lower) || a.sub.toLowerCase().includes(lower)));
    return [
      { title: "Pages", items: pages },
      { title: "Actions", items: acts },
    ].filter((g) => g.items.length);
  }, [q, recent, actions]);

  const flat = groups.flatMap((g) => g.items);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const run = (it: Item | undefined) => {
    if (!it) return;
    if (it.kind === "page") go(it.s.href);
    else it.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(flat[sel]);
    } else if (e.key === "Escape") {
      close();
    }
  };

  if (!open) return null;
  let idx = -1;
  return (
    <div className="palette-backdrop fixed inset-0 z-[80] flex items-start justify-center px-3 pt-[max(env(safe-area-inset-top),1rem)] sm:pt-[12vh]" onMouseDown={close} role="presentation">
      <div className="palette neon-ring w-full max-w-xl overflow-hidden rounded-[1.6rem]" role="dialog" aria-modal="true" aria-label="Search LifeHub" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={20} className="shrink-0 text-accent" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={`Search ${sections.length} pages or type a command…`}
            className="h-14 min-w-0 flex-1 bg-transparent text-[1.05rem] font-medium outline-none placeholder:text-faint"
            enterKeyHint="go"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <button onClick={close} aria-label="Close search" className="grid size-8 place-items-center rounded-full bg-surface-2 text-muted hover:text-ink">
            <X size={16} />
          </button>
        </div>

        {!q.trim() && pins.length > 0 && (
          <div className="border-b border-line px-4 py-3">
            <p className="palette-heading">Pinned</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {pins.map((s) => {
                const Icon = s.icon;
                return (
                  <button key={s.href} onClick={() => go(s.href)} className="palette-chip" style={{ "--tile": s.color } as React.CSSProperties}>
                    <Icon size={14} strokeWidth={2.4} /> {s.short ?? s.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div ref={listRef} className="max-h-[min(60vh,28rem)] overflow-y-auto overscroll-contain p-2">
          {groups.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">Nothing found — press Enter to ask the assistant.</p>}
          {groups.map((g) => (
            <div key={g.title} className="mb-1">
              <p className="palette-heading px-3 pb-1 pt-2">{g.title}</p>
              {g.items.map((it) => {
                idx += 1;
                const i = idx;
                const active = i === sel;
                const Icon = it.kind === "page" ? it.s.icon : it.icon;
                const color = it.kind === "page" ? it.s.color : it.color;
                return (
                  <div
                    key={it.kind === "page" ? it.s.href : it.id}
                    data-idx={i}
                    onMouseMove={() => setSel(i)}
                    className={`palette-row group flex items-center gap-3 rounded-2xl px-3 py-2.5 ${active ? "palette-row-on" : ""}`}
                    style={{ "--tile": color } as React.CSSProperties}
                  >
                    <button onClick={() => run(it)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="palette-icon">
                        <Icon size={18} strokeWidth={2.2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{it.kind === "page" ? it.s.label : it.label}</span>
                        <span className="block truncate text-xs text-muted">{it.kind === "page" ? `${it.s.group} · ${it.s.blurb}` : it.sub}</span>
                      </span>
                    </button>
                    {it.kind === "page" && it.s.href !== "/" && (
                      <button
                        onClick={() => togglePin(it.s.href)}
                        aria-label={isPinned(it.s.href) ? `Unpin ${it.s.label}` : `Pin ${it.s.label}`}
                        className={`grid size-8 shrink-0 place-items-center rounded-full transition-opacity ${isPinned(it.s.href) ? "text-[#ffd60a]" : "text-faint opacity-0 group-hover:opacity-100"} ${active ? "opacity-100" : ""}`}
                      >
                        <Star size={15} fill={isPinned(it.s.href) ? "currentColor" : "none"} />
                      </button>
                    )}
                    {active ? <CornerDownLeft size={15} className="shrink-0 text-accent" /> : <ArrowRight size={15} className="shrink-0 text-faint" />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-faint sm:flex">
          <span><kbd>↑</kbd> <kbd>↓</kbd> move</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>esc</kbd> close</span>
          <span className="ml-auto"><kbd>⌘</kbd> <kbd>K</kbd> anywhere</span>
        </div>
      </div>
    </div>
  );
}
