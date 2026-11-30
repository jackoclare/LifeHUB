"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Presentation, Search, Settings, Star } from "lucide-react";
import { findSection, hubSections, hubs, mobileTabs, sections, type Hub, type Section } from "@/lib/nav";
import { ThemeToggle } from "./ThemeToggle";
import { Assistant } from "./assistant/Assistant";
import { LocationBanner } from "./LocationBanner";
import { CommandPalette } from "./CommandPalette";
import { useEffect, useState } from "react";
import { autoLocate } from "@/lib/weather";
import { syncPrefsFromAccount } from "@/lib/prefs";
import { openSearch, rememberVisit, useNavMemory } from "@/lib/recents";
import { VibeProvider } from "@/lib/vibe";
import { LivingBackground } from "./LivingBackground";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showcase = pathname.startsWith("/showcase");
  const tabIndex = mobileTabs.findIndex((t) => !t.href.startsWith("#") && isActive(pathname, t.href));
  const activeTab = tabIndex >= 0 ? tabIndex : 1; // any other page lives under Apps

  useEffect(() => {
    autoLocate();
    syncPrefsFromAccount().catch(() => {});
  }, []);
  useEffect(() => {
    rememberVisit(pathname);
  }, [pathname]);

  // Tab bar shrinks while scrolling down; a thin neon bar shows how far down the page you are
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const root = document.documentElement;
    const onScroll = () => {
      const y = window.scrollY;
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      root.style.setProperty("--scroll", String(Math.min(1, y / max)));
      if (Math.abs(y - last) < 6) return;
      setCompact(y > last && y > 80);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Showcase runs full-screen with no app chrome
  if (showcase) {
    return (
      <VibeProvider>
        <CommandPalette />
        {children}
      </VibeProvider>
    );
  }

  return (
    <VibeProvider>
      <div className="min-h-dvh lg:flex">
        <LivingBackground />
        <div className="aurora" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="dot-grid" aria-hidden />
        <div className="scroll-progress" aria-hidden />

        <Sidebar pathname={pathname} />

        {/* ---------- Page ---------- */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="liquid pt-safe sticky top-0 z-30 lg:hidden">
            <div className="flex h-14 items-center gap-3 px-4">
              <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="LifeHub home">
                <Logo />
              </Link>
              <button onClick={() => openSearch()} className="search-pill flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full px-3.5 text-sm text-faint">
                <Search size={16} className="shrink-0 text-accent" />
                <span className="truncate">Search {sections.length} pages…</span>
              </button>
              <Link href="/settings" aria-label="Settings" className="hero-glass grid size-10 shrink-0 place-items-center rounded-full text-muted">
                <Settings size={18} />
              </Link>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
            <div key={pathname} className="page-enter">
              <LocationBanner />
              {children}
            </div>
          </main>

          <Assistant />
          <CommandPalette />

          {/* Mobile bottom tab bar */}
          <nav
            aria-label="Tabs"
            className={`liquid tabbar fixed inset-x-3 z-40 mx-auto max-w-md rounded-[2rem] lg:hidden ${compact ? "tabbar-compact" : ""}`}
            style={{ bottom: "calc(env(safe-area-inset-bottom) + 0.6rem)" }}
          >
            <ul className="relative grid grid-cols-5 px-1">
              <span
                aria-hidden
                className="tab-pill absolute w-[20%] px-1.5 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                style={{ transform: `translateX(${activeTab * 100}%)` }}
              >
                <span
                  className="block h-full rounded-[1.4rem] transition-colors duration-500"
                  style={{ background: `color-mix(in srgb, ${mobileTabs[activeTab].color} 16%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${mobileTabs[activeTab].color} 22%, transparent)` }}
                />
              </span>
              {mobileTabs.map((t, i) => {
                const Icon = t.icon;
                if (t.href === "#search") {
                  return (
                    <li key={t.href} className="relative grid place-items-center">
                      <button onClick={() => openSearch()} aria-label="Search LifeHub" className="search-orb grid size-[3.25rem] place-items-center rounded-full text-white active:scale-90">
                        <Icon size={23} strokeWidth={2.6} />
                      </button>
                    </li>
                  );
                }
                const active = i === activeTab;
                return (
                  <li key={t.href} className="relative">
                    <Link
                      href={t.href}
                      aria-current={active ? "page" : undefined}
                      className={`tab-link flex flex-col items-center justify-center gap-1 text-[0.68rem] font-semibold transition-colors active:scale-90 ${active ? "text-ink" : "text-faint"}`}
                    >
                      <Icon size={22} strokeWidth={active ? 2.3 : 1.8} className={`transition-transform duration-300 ${active ? "-translate-y-0.5 scale-110" : ""}`} style={{ color: active ? t.color : undefined }} />
                      <span className="tab-label">{t.short ?? t.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </VibeProvider>
  );
}

/* ---------- Desktop sidebar: search, pinned, then every page under its hub ---------- */

function Sidebar({ pathname }: { pathname: string }) {
  const current = findSection("/" + (pathname.split("/")[1] ?? ""));
  const activeHub = current?.group;
  const { pins: allPins } = useNavMemory();
  const pins = allPins.filter((p) => p.group !== "Today");
  const [openHubs, setOpenHubs] = useState<Hub[]>([]);
  useEffect(() => {
    if (activeHub) setOpenHubs((o) => (o.includes(activeHub) ? o : [...o, activeHub]));
  }, [activeHub]);
  const toggle = (h: Hub) => setOpenHubs((o) => (o.includes(h) ? o.filter((x) => x !== h) : [...o, h]));
  const today = hubSections("Today");

  return (
    <aside className="glass sidebar sticky top-0 hidden h-dvh w-[17rem] shrink-0 flex-col border-r border-line px-3 py-5 lg:flex">
      <Link href="/" className="mb-5 flex items-center gap-2.5 px-2.5">
        <Logo />
        <span className="text-lg font-bold tracking-tight">
          Life<span className="text-accent">Hub</span>
        </span>
      </Link>

      <button onClick={() => openSearch()} className="search-pill mb-5 flex h-10 items-center gap-2 rounded-xl px-3 text-sm text-faint">
        <Search size={16} className="text-accent" />
        <span className="flex-1 text-left">Search anything…</span>
        <kbd>⌘K</kbd>
      </button>

      <nav className="-mx-1 flex-1 space-y-5 overflow-y-auto px-1 [scrollbar-width:thin]" aria-label="Main">
        <ul className="space-y-0.5">
          {today.map((s) => (
            <NavItem key={s.href} s={s} active={isActive(pathname, s.href)} />
          ))}
        </ul>

        {pins.length > 0 && (
          <div>
            <p className="side-heading">
              <Star size={11} fill="currentColor" className="text-[#ffd60a]" /> Pinned
            </p>
            <ul className="space-y-0.5">
              {pins.map((s) => (
                <NavItem key={s.href} s={s} active={isActive(pathname, s.href)} />
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="side-heading">Everything</p>
          <ul className="space-y-0.5">
            {hubs
              .filter((h) => h.id !== "Today")
              .map((h) => {
                const parts = hubSections(h.id);
                const open = openHubs.includes(h.id);
                const hasActive = parts.some((p) => isActive(pathname, p.href));
                const Icon = h.icon;
                return (
                  <li key={h.id}>
                    <button
                      onClick={() => toggle(h.id)}
                      aria-expanded={open}
                      className={`side-hub flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-[0.93rem] font-semibold transition-colors ${hasActive ? "text-ink" : "text-muted hover:text-ink"}`}
                      style={{ "--tile": h.color } as React.CSSProperties}
                    >
                      <span className="side-icon">
                        <Icon size={15} strokeWidth={2.3} />
                      </span>
                      <span className="flex-1 text-left">{h.id}</span>
                      <span className="text-[11px] font-medium text-faint">{parts.length}</span>
                      <ChevronDown size={15} className={`text-faint transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                    </button>
                    <div className={`side-drawer ${open ? "side-drawer-open" : ""}`}>
                      <ul className="ml-[1.35rem] space-y-0.5 border-l border-line py-1 pl-2.5">
                        {parts.map((s) => (
                          <NavItem key={s.href} s={s} active={isActive(pathname, s.href)} small />
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>
      </nav>

      <div className="mt-3 space-y-1 border-t border-line pt-3">
        <Link href="/showcase" className="show-off-btn flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold">
          <Presentation size={16} /> Show off mode
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/settings" className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${isActive(pathname, "/settings") ? "text-ink" : "text-muted hover:text-ink"}`}>
            <Settings size={16} /> Settings
          </Link>
          <ThemeToggle compact />
        </div>
      </div>
    </aside>
  );
}

function NavItem({ s, active, small }: { s: Section; active: boolean; small?: boolean }) {
  const Icon = s.icon;
  return (
    <li>
      <Link
        href={s.href}
        aria-current={active ? "page" : undefined}
        className={`side-link flex items-center gap-3 rounded-xl px-2.5 ${small ? "py-1.5 text-[0.88rem]" : "py-2 text-[0.93rem]"} font-medium ${active ? "side-link-on" : "text-muted hover:text-ink"}`}
        style={{ "--tile": s.color } as React.CSSProperties}
      >
        {!small && (
          <span className="side-icon">
            <Icon size={15} strokeWidth={2.3} />
          </span>
        )}
        {small && <Icon size={15} strokeWidth={2.2} className="side-small-icon shrink-0" />}
        <span className="truncate">{s.label}</span>
      </Link>
    </li>
  );
}

// Villa claret & sky blue (Jack picked this on 30 Nov)
const LOGO_COLS = ["#95BFE5", "#95BFE5", "#95BFE5", "#95BFE5", "#FFFFFF", "#95BFE5", "#95BFE5", "#95BFE5", "#95BFE5"];
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
      <rect width="32" height="32" rx="8" fill="#670E36" />
      {LOGO_COLS.map((c, i) => (
        <rect key={c} x={6.5 + (i % 3) * 6.75} y={6.5 + Math.floor(i / 3) * 6.75} width="5.5" height="5.5" rx="1.4" fill={c} />
      ))}
    </svg>
  );
}
