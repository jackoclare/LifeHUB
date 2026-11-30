"use client";

import { useEffect, useState } from "react";

/** Teams Jack follows (on this device). Villa is always in by default. */
const KEY = "mlh.myteams.v1";
const EVT = "mlh-myteams";
const DEFAULT = ["Aston Villa"];

export function readTeams(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(v) ? v : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

export function useMyTeams() {
  const [teams, setTeams] = useState<string[]>(DEFAULT);
  useEffect(() => {
    const sync = () => setTeams(readTeams());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const toggle = (name: string) => {
    const cur = readTeams();
    const next = cur.includes(name) ? cur.filter((t) => t !== name) : [...cur, name];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(EVT));
  };
  const has = (name: string) => teams.includes(name);
  return { teams, toggle, has };
}
