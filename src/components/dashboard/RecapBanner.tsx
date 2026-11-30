"use client";

import Link from "next/link";
import { CalendarHeart, ChevronRight } from "lucide-react";

/** First week of each month: "Your November is ready". */
export function RecapBanner() {
  const now = new Date();
  if (now.getDate() > 7) return null;
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 15).toLocaleDateString("en-GB", { month: "long" });
  return (
    <Link href="/recap" className="recap-hero mb-5 flex items-center gap-3 rounded-[1.6rem] p-4 text-white active:scale-[0.99]">
      <span className="grid size-11 shrink-0 place-items-center rounded-[0.9rem] bg-white/15">
        <CalendarHeart size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Your {last} recap is ready</span>
        <span className="block truncate text-xs text-white/75">Villa, habits, walks and plans — tap to see and share</span>
      </span>
      <ChevronRight size={18} className="text-white/70" />
    </Link>
  );
}
