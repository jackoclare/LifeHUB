"use client";

import Link from "next/link";
import { BellPlus, Check, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAlerts } from "@/app/alerts/AlertsView";
import { runActions } from "@/lib/aiActions";
import { upcomingCollections, ukToday } from "@/lib/bins";
import { usePrefs } from "@/lib/prefs";

/**
 * The assistant noticing things for you: "Your MOT is due in 10 days — want a reminder to book it?"
 * Built from Alerts plus birthdays, returns and bins. Dismissed ones stay hidden for 3 days.
 */
export type HeadsUp = { id: string; emoji: string; title: string; say: string; href: string; remind?: { title: string; date: string } };

const DISMISS = "mlh.headsup.dismissed.v1";
const day0 = (iso: string) => new Date(`${iso}T12:00:00`).getTime();
const addDays = (iso: string, n: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(day0(iso) + n * 864e5));
const daysUntil = (iso: string) => Math.round((day0(iso) - day0(ukToday())) / 864e5);
/** Remind a few days before, but never in the past (then tomorrow). */
const remindDate = (due: string, before: number) => {
  const t = ukToday();
  const want = addDays(due, -before);
  return want > t ? want : addDays(t, 1);
};

function readDismissed(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(DISMISS) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export function dismissHeadsUp(id: string) {
  const d = readDismissed();
  d[id] = Date.now();
  try {
    localStorage.setItem(DISMISS, JSON.stringify(d));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event("mlh-headsup"));
}

export function useHeadsUps(): HeadsUp[] {
  const alerts = useAlerts();
  const prefs = usePrefs();
  const [dismissed, setDismissed] = useState<Record<string, number>>({});
  useEffect(() => {
    const load = () => setDismissed(readDismissed());
    load();
    window.addEventListener("mlh-headsup", load);
    return () => window.removeEventListener("mlh-headsup", load);
  }, []);

  return useMemo(() => {
    const out: HeadsUp[] = [];
    const today = ukToday();

    for (const a of alerts) {
      if (a.id.startsWith("veh-")) {
        const thing = a.title.split(" — ")[0];
        const due = addDays(today, Math.max(0, Math.round(a.days)));
        out.push({
          id: a.id,
          emoji: a.emoji,
          title: a.title,
          say: a.days < 0 ? `${thing} is overdue — sort it today?` : `${thing} due ${a.detail.split(" · ")[0].toLowerCase()}. Want a reminder to book it?`,
          href: a.href,
          remind: a.days > 1 ? { title: `Book ${thing.toLowerCase()} — ${a.title.split(" — ")[1] ?? "car"}`, date: remindDate(due, 7) } : undefined,
        });
      } else if (a.id.startsWith("doc-")) {
        out.push({ id: a.id, emoji: a.emoji, title: a.title, say: `${a.detail}. Want a reminder to renew it?`, href: a.href, remind: { title: `Renew: ${a.title.replace(/ (has expired|expires)$/, "")}`, date: remindDate(addDays(today, Math.max(0, Math.round(a.days))), 7) } });
      } else if (a.id.startsWith("home-")) {
        out.push({ id: a.id, emoji: a.emoji, title: a.title, say: `${a.detail} — tick it off when it's done.`, href: a.href });
      } else if (a.id.startsWith("wx-")) {
        out.push({ id: `${a.id}-${today}`, emoji: a.emoji, title: a.title, say: "Weather warning near you — worth taking a coat and checking travel.", href: a.href });
      } else if (a.emoji === "💷" && a.days <= 2) {
        out.push({ id: a.id, emoji: a.emoji, title: a.title, say: `${a.detail} — make sure the money's there.`, href: a.href });
      } else if (a.emoji === "🔔") {
        out.push({ id: a.id, emoji: a.emoji, title: a.title, say: a.detail, href: a.href });
      } else if (a.emoji === "⚽" && a.days <= 2.6) {
        out.push({ id: a.id, emoji: a.emoji, title: a.title, say: `${a.detail}. Lineups appear about an hour before kick-off.`, href: a.href });
      }
    }

    for (const b of prefs.birthdays ?? []) {
      const [m, d] = b.date.split("-");
      let next = `${today.slice(0, 4)}-${m}-${d}`;
      if (next < today) next = `${Number(today.slice(0, 4)) + 1}-${m}-${d}`;
      const n = daysUntil(next);
      if (n > 10) continue;
      out.push({
        id: `bday-${b.id}-${next}`,
        emoji: "🎂",
        title: `${b.name}'s birthday`,
        say: n === 0 ? "It's today! Send them a message." : `In ${n} day${n === 1 ? "" : "s"}${b.gift ? ` — gift idea: ${b.gift}` : ""}. Want a reminder to get a card?`,
        href: "/birthdays",
        remind: n >= 3 ? { title: `Card/present for ${b.name}`, date: remindDate(next, 3) } : undefined,
      });
    }

    for (const w of prefs.warranties ?? []) {
      if (!w.returnBy) continue;
      const n = daysUntil(w.returnBy);
      if (n < 0 || n > 5) continue;
      out.push({ id: `ret-${w.id}`, emoji: "↩️", title: `Return ${w.item}?`, say: n === 0 ? "Last day to return it is today." : `Return window closes in ${n} day${n === 1 ? "" : "s"}.`, href: "/warranties" });
    }

    const nextBins = upcomingCollections(prefs.bins ?? null, today, 1)[0];
    if (nextBins && daysUntil(nextBins.date) === 1) {
      out.push({ id: `bins-${nextBins.date}`, emoji: "🗑️", title: "Bins out tonight", say: nextBins.bins.map((x) => x.name).join(" + ") + " — collection tomorrow.", href: "/bins" });
    }

    const cutoff = Date.now() - 3 * 864e5;
    return out.filter((h) => !(dismissed[h.id] > cutoff)).slice(0, 6);
  }, [alerts, prefs, dismissed]);
}

/** List of heads-ups with one-tap actions (used inside the assistant). */
export function HeadsUpList({ items, onNavigate }: { items: HeadsUp[]; onNavigate?: () => void }) {
  const [done, setDone] = useState<Record<string, string>>({});
  if (!items.length) return null;
  return (
    <div className="mb-3">
      <p className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-faint">Heads-up from me</p>
      <ul className="space-y-2">
        {items.map((h) => (
          <li key={h.id} className="headsup flex items-start gap-3 rounded-2xl bg-surface-2 p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-bg text-lg">{h.emoji}</span>
            <div className="min-w-0 flex-1">
              <Link href={h.href} onClick={onNavigate} className="block truncate text-sm font-semibold">
                {h.title}
              </Link>
              <p className="text-xs text-muted">{done[h.id] ?? h.say}</p>
              {h.remind && !done[h.id] && (
                <button
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-white active:scale-95"
                  onClick={async () => {
                    const [r] = await runActions([{ type: "calendar", title: h.remind!.title, date: h.remind!.date, time: "09:00", kind: "reminder" }]);
                    if (r?.ok) {
                      setDone((d) => ({ ...d, [h.id]: `✓ Reminder set — ${r.label}` }));
                      setTimeout(() => dismissHeadsUp(h.id), 2500);
                    } else setDone((d) => ({ ...d, [h.id]: `Couldn't set it: ${r?.error ?? "try again"}` }));
                  }}
                >
                  <BellPlus size={13} /> Remind me
                </button>
              )}
              {done[h.id]?.startsWith("✓") && <Check size={14} className="mt-1 text-[#30d158]" />}
            </div>
            <button onClick={() => dismissHeadsUp(h.id)} aria-label={`Dismiss ${h.title}`} className="grid size-7 shrink-0 place-items-center rounded-full text-faint hover:text-ink">
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
