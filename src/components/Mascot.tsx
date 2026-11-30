"use client";

import type { Mood } from "@/lib/vibe";

/**
 * LifeHub's assistant mark — a clean four-point sparkle on a white disc (replaced the stick man, 30 Nov).
 * Mood shows quietly: Villa claret & blue after a win, a moon late at night, greyed out after a loss.
 */

/** 1–26 December */
export function isXmas(d = new Date()) {
  if (typeof window !== "undefined") {
    try {
      const q = new URLSearchParams(window.location.search).get("xmas");
      if (q === "demo") sessionStorage.setItem("mlh.xmas", "1");
      if (q === "off") sessionStorage.removeItem("mlh.xmas");
      if (sessionStorage.getItem("mlh.xmas")) return true;
    } catch {}
  }
  return d.getMonth() === 11 && d.getDate() <= 26;
}

export function Mascot({ mood = "happy", size = 56, className = "", title }: { mood?: Mood; size?: number; className?: string; title?: string }) {
  const party = mood === "party";
  const sad = mood === "gutted";
  const sleepy = mood === "sleepy";
  const disc = party ? "#670E36" : "#f2f2f7";
  const star = party ? "#95BFE5" : sad ? "#8e8e93" : "#0a84ff";
  const star2 = party ? "#ffffff" : sad ? "#aeaeb2" : "#5ac8fa";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={title ?? "LifeHub assistant"}>
      {title && <title>{title}</title>}
      <circle cx="50" cy="50" r="46" fill={disc} />
      <path d="M46 22 C48 38 52 42 68 46 C52 50 48 54 46 70 C44 54 40 50 24 46 C40 42 44 38 46 22 Z" fill={star} />
      <path d="M70 22 C71 29 73 31 80 32 C73 33 71 35 70 42 C69 35 67 33 60 32 C67 31 69 29 70 22 Z" fill={star2} />
      {sleepy && <path d="M74 64 a10 10 0 1 0 8 14 a8 8 0 1 1 -8 -14 Z" fill="#8e8e93" />}
    </svg>
  );
}
