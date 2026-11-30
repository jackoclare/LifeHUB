"use client";

import Link from "next/link";
import { ChevronDown, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { readCache, writeCache } from "@/lib/cache";
import type { TableRow, VillaData, VillaGame } from "@/app/api/villa/route";
import { MatchPreview } from "./MatchPreview";

const VILLA_ID = "362";
const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 >= 11 && n % 100 <= 13 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
const RES = { W: "#30d158", D: "#8e8e93", L: "#ff453a" } as const;

function useVilla() {
  const [d, setD] = useState<VillaData | null>(null);
  useEffect(() => {
    const cached = readCache<VillaData>("villa.hub", 30 * 60e3);
    if (cached) setD(cached);
    fetch("/api/villa")
      .then((r) => r.json())
      .then((j: VillaData) => {
        if (j.table?.length) writeCache("villa.hub", j);
        setD((old) => (j.table?.length || !old ? j : old));
      })
      .catch(() => {});
  }, []);
  return d;
}

function countdown(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms < 0) return "Kicking off";
  const days = Math.floor(ms / 864e5);
  const hrs = Math.floor((ms % 864e5) / 36e5);
  if (days > 0) return `${days}d ${hrs}h`;
  const mins = Math.floor((ms % 36e5) / 6e4);
  return `${hrs}h ${mins}m`;
}
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

/** Aston Villa on Home: league position, last five results, next fixtures and the table around Villa. */
export function VillaHub() {
  const d = useVilla();
  const [full, setFull] = useState(false);
  if (!d) return <div className="card mb-6 h-64 animate-pulse" />;
  if (!d.villa && !d.next.length) return null;
  const v = d.villa;
  const nextGame = d.next[0];
  const around = v ? d.table.filter((r) => Math.abs(r.rank - v.rank) <= 2) : d.table.slice(0, 5);
  const rows = full ? d.table : around;

  return (
    <section className="villa-hub card mb-6 overflow-hidden">
      {/* Header strip in Villa colours */}
      <div className="villa-band flex items-center gap-3 px-4 py-3.5 sm:px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://a.espncdn.com/i/teamlogos/soccer/500/362.png" alt="" className="size-11 shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-bold leading-tight text-white">Aston Villa</h2>
          <p className="text-xs text-white/70">{d.season ?? "Premier League"}</p>
        </div>
        {v && (
          <div className="text-right">
            <p className="font-display text-3xl font-extrabold leading-none text-white tabular-nums">{ord(v.rank)}</p>
            <p className="mt-1 text-[11px] font-semibold text-white/75">
              {v.pts} pts · {v.w}W {v.d}D {v.l}L
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-2">
        <div className="space-y-5">
          {/* Next match */}
          {nextGame && (
            <div>
              <p className="villa-label">Next match</p>
              <div className="mt-2 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                {nextGame.oppLogo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={nextGame.oppLogo} alt="" className="size-10 object-contain" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {nextGame.home ? "vs" : "at"} {nextGame.opp}
                  </p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted">
                    {when(nextGame.date)}
                    {nextGame.venue && (
                      <>
                        {" · "}
                        <MapPin size={11} /> {nextGame.venue}
                      </>
                    )}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white" suppressHydrationWarning>
                  {countdown(nextGame.date)}
                </span>
              </div>
              <MatchPreview game={nextGame} table={d.table} form={d.form} />
              {d.next.length > 1 && (
                <ul className="mt-2 space-y-1 px-1 text-xs text-muted">
                  {d.next.slice(1).map((g) => (
                    <li key={g.date} className="flex justify-between gap-2">
                      <span className="truncate">
                        {g.home ? "vs" : "at"} {g.opp}
                      </span>
                      <span className="shrink-0">{when(g.date)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Form */}
          {d.form.length > 0 && (
            <div>
              <p className="villa-label">Last {d.form.length} results</p>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {[...d.form].reverse().map((g) => (
                  <FormTile key={g.date} g={g} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        {d.table.length > 0 && (
          <div>
            <div className="flex items-center justify-between">
              <p className="villa-label">Premier League table</p>
              <button onClick={() => setFull((f) => !f)} className="flex items-center gap-1 text-xs font-semibold text-accent">
                {full ? "Show less" : "Full table"} <ChevronDown size={14} className={`transition-transform ${full ? "rotate-180" : ""}`} />
              </button>
            </div>
            <table className="mt-2 w-full text-sm">
              <thead className="text-[11px] text-faint">
                <tr>
                  <th className="w-7 py-1 text-left font-medium">#</th>
                  <th className="py-1 text-left font-medium">Team</th>
                  <th className="w-8 py-1 text-right font-medium">P</th>
                  <th className="w-10 py-1 text-right font-medium">GD</th>
                  <th className="w-10 py-1 text-right font-medium">Pts</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <TableLine key={r.id} r={r} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="px-4 pb-3 text-[10px] text-faint sm:px-5">
        Data: ESPN · <Link href="/sport" className="underline">More in Sport</Link>
      </p>
    </section>
  );
}

function FormTile({ g }: { g: VillaGame }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-surface-2 px-1 py-2 text-center" title={`${g.home ? "vs" : "at"} ${g.opp}`}>
      <span className="grid size-7 place-items-center rounded-full text-xs font-extrabold text-white" style={{ background: g.res ? RES[g.res] : "#8e8e93" }}>
        {g.res}
      </span>
      <span className="text-[11px] font-bold tabular-nums">
        {g.us}-{g.them}
      </span>
      <span className="w-full truncate text-[10px] text-muted">{g.opp}</span>
    </div>
  );
}

function TableLine({ r }: { r: TableRow }) {
  const villa = r.id === VILLA_ID;
  return (
    <tr className={villa ? "villa-row font-semibold" : ""}>
      <td className="py-1.5 pl-1 tabular-nums text-muted">{r.rank}</td>
      <td className="py-1.5">
        <span className="flex items-center gap-2">
          {r.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.logo} alt="" loading="lazy" className="size-5 object-contain" />
          )}
          <span className="truncate">{r.short}</span>
        </span>
      </td>
      <td className="py-1.5 text-right tabular-nums text-muted">{r.p}</td>
      <td className="py-1.5 text-right tabular-nums text-muted">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
      <td className="py-1.5 pr-1 text-right font-semibold tabular-nums">{r.pts}</td>
    </tr>
  );
}
