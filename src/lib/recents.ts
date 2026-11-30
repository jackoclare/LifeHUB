"use client";

import { useEffect, useState } from "react";
import { findSection, type Section } from "@/lib/nav";

/** Recently opened pages and pinned favourites — kept on this device (quick, no account changes). */
const RECENT = "mlh.recent.v1";
const PINS = "mlh.pins.v1";
const EVT = "mlh-nav-memory";
const DEFAULT_PINS = ["/calendar", "/shopping", "/sport", "/weather", "/fuel", "/habits"];

function read(key: string, fallback: string[]): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (Array.isArray(v)) return v.filter((x): x is string => typeof x === "string");
  } catch {
    /* storage unavailable */
  }
  return fallback;
}

function write(key: string, value: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVT));
}

/** Remember a page visit (only real sections, not Home itself). */
export function rememberVisit(pathname: string) {
  const base = "/" + (pathname.split("/")[1] ?? "");
  if (base === "/" || base === "/menu" || !findSection(base)) return;
  const list = read(RECENT, []).filter((h) => h !== base);
  write(RECENT, [base, ...list].slice(0, 8));
}

export function togglePin(href: string) {
  const pins = read(PINS, DEFAULT_PINS);
  write(PINS, pins.includes(href) ? pins.filter((h) => h !== href) : [...pins, href].slice(0, 12));
}

const toSections = (hrefs: string[]) => hrefs.map((h) => findSection(h)).filter((s): s is Section => !!s);

export function useNavMemory() {
  const [recent, setRecent] = useState<Section[]>([]);
  const [pins, setPins] = useState<Section[]>([]);
  useEffect(() => {
    const load = () => {
      setRecent(toSections(read(RECENT, [])));
      setPins(toSections(read(PINS, DEFAULT_PINS)));
    };
    load();
    window.addEventListener(EVT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(EVT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return { recent, pins, isPinned: (href: string) => pins.some((p) => p.href === href) };
}

/** Open the search palette from anywhere. */
export function openSearch(query?: string) {
  window.dispatchEvent(new CustomEvent("lifehub-search", { detail: query }));
}
