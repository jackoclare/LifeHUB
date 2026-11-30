"use client";

import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";
import { useState } from "react";
import { LiveBadge } from "@/components/news/NewsWidgets";
import { timeAgo, useHeadlines, type Feed } from "@/lib/news";

const TABS: { feed: Feed; label: string }[] = [
  { feed: "villa", label: "Villa" },
  { feed: "football", label: "Football" },
  { feed: "sport", label: "All sport" },
];

/** Big football news section on Home: lead story + a swipeable row of more headlines (BBC Sport). */
export function FootballNews() {
  const [feed, setFeed] = useState<Feed>("villa");
  const { items, loading } = useHeadlines(feed);
  const [lead, ...rest] = items;
  const more = rest.slice(0, 8);

  return (
    <section className="fb-news mb-6" style={{ "--tile": "var(--c-sport)" } as React.CSSProperties}>
      <div className="mb-3 flex items-center gap-3">
        <span className="hub-badge grid size-9 place-items-center rounded-xl">
          <Trophy size={17} strokeWidth={2.3} />
        </span>
        <h2 className="flex-1 font-display text-lg font-bold tracking-tight">Football news</h2>
        <LiveBadge />
        <Link href="/news" className="grid size-8 place-items-center rounded-full bg-surface-2 text-muted hover:text-ink" aria-label="All news">
          <ArrowUpRight size={15} />
        </Link>
      </div>

      <div className="mb-3 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.feed}
            onClick={() => setFeed(t.feed)}
            className={`h-8 rounded-full px-3.5 text-sm font-semibold transition-all active:scale-95 ${feed === t.feed ? "fb-tab-on" : "bg-surface-2 text-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !lead ? (
        <div className="card h-56 animate-pulse" />
      ) : !lead ? (
        <p className="card p-6 text-sm text-muted">No headlines right now — try another tab.</p>
      ) : (
        <div key={feed} className="page-enter grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <a href={lead.link} target="_blank" rel="noopener noreferrer" className="fb-lead group relative block overflow-hidden rounded-[1.6rem]">
            {lead.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={lead.image} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />
            )}
            <span className="fb-shade absolute inset-0" />
            <span className="relative flex h-full min-h-[15rem] flex-col justify-end p-4 sm:p-5">
              <span className="mb-2 w-fit rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#c99bff] backdrop-blur">
                Top story · {timeAgo(lead.published)}
              </span>
              <span className="font-display text-xl font-bold leading-tight text-white sm:text-2xl">{lead.title}</span>
              {lead.summary && <span className="mt-1.5 line-clamp-2 text-sm text-white/75">{lead.summary}</span>}
            </span>
          </a>

          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible">
            {more.map((h, i) => (
              <li key={h.link} className={`shrink-0 snap-start ${i > 3 ? "lg:hidden" : ""}`}>
                <a href={h.link} target="_blank" rel="noopener noreferrer" className="fb-item card group flex h-full w-64 gap-3 p-2.5 lg:w-auto">
                  <span className="relative size-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    {h.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 py-0.5">
                    <span className="line-clamp-3 text-[0.9rem] font-semibold leading-snug">{h.title}</span>
                    <span className="mt-1 block text-[11px] text-faint">BBC Sport · {timeAgo(h.published)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
