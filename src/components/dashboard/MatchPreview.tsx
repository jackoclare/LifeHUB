"use client";

import { Shirt, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { askAi } from "@/app/ai/AiChat";
import type { Lineup } from "@/app/api/preview/route";
import type { TableRow, VillaGame } from "@/app/api/villa/route";

const VILLA = "362";
const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 >= 11 && n % 100 <= 13 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

/** Next Villa match: AI predicted score (tap once, remembered) + team news once ESPN publishes the line-ups. */
export function MatchPreview({ game, table, form }: { game: VillaGame; table: TableRow[]; form: VillaGame[] }) {
  const key = `villa.pred.${game.id}`;
  const [pred, setPred] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lineups, setLineups] = useState<Lineup[] | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem(key);
      setPred(v && !v.startsWith("Couldn't") ? v : null);
    } catch {
      /* ignore */
    }
  }, [key]);

  // Line-ups appear about an hour before kick-off — only ask from 2 hours out
  const ko = new Date(game.date).getTime();
  const soon = Date.now() > ko - 2 * 3600e3;
  useEffect(() => {
    if (!soon) return;
    let alive = true;
    const load = () =>
      fetch(`/api/preview?id=${game.id}`)
        .then((r) => r.json())
        .then((j: { lineups?: Lineup[] }) => alive && setLineups(j.lineups ?? []))
        .catch(() => {});
    load();
    const t = setInterval(load, 5 * 60e3);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [game.id, soon]);

  const villa = table.find((r) => r.id === VILLA);
  const opp = table.find((r) => r.short === game.opp || r.team === game.opp || r.team.includes(game.opp) || game.opp.includes(r.short));

  const predict = async () => {
    setBusy(true);
    setErr(null);
    const formTxt = [...form].reverse().map((g) => `${g.res} ${g.us}-${g.them} ${g.home ? "v" : "at"} ${g.opp}`).join(", ");
    const prompt = `Predict the score of Aston Villa ${game.home ? "v" : "at"} ${game.opp} (${game.home ? "at Villa Park" : "away"}). ${villa ? `Villa are ${ord(villa.rank)} on ${villa.pts} pts (GD ${villa.gd}).` : ""} ${opp ? `${opp.short} are ${ord(opp.rank)} on ${opp.pts} pts (GD ${opp.gd}).` : ""} Villa's last results: ${formTxt || "unknown"}.
Answer with exactly two lines and nothing else:
Line 1: the score written as "${game.home ? "Villa" : game.opp} X–Y ${game.home ? game.opp : "Villa"}"
Line 2: one short, fun sentence explaining why (max 20 words).
Don't add anything to my calendar or lists.`;
    const r = await askAi({ messages: [{ role: "user", text: prompt }] });
    setBusy(false);
    if (r.text) {
      const t = r.text.trim().split("\n").filter(Boolean).slice(0, 2).join("\n");
      setPred(t);
      try {
        localStorage.setItem(key, t);
      } catch {
        /* ignore */
      }
    } else setErr(r.error ?? "Couldn't predict right now — try again.");
  };

  const [score, why] = (pred ?? "").split("\n");
  const ours = lineups?.find((l) => /villa/i.test(l.team));
  const theirs = lineups?.find((l) => !/villa/i.test(l.team));

  return (
    <div className="mt-3 space-y-3">
      {/* Prediction */}
      <div className="rounded-2xl bg-surface-2 p-3">
        <p className="villa-label flex items-center gap-1.5">
          <Sparkles size={12} /> AI prediction
        </p>
        {pred ? (
          <>
            <p className="mt-1.5 text-lg font-extrabold tabular-nums">{score}</p>
            {why && <p className="text-xs text-muted">{why}</p>}
            <button onClick={predict} disabled={busy} className="mt-1.5 text-xs font-semibold text-accent">
              {busy ? "Thinking…" : "Ask again"}
            </button>
          </>
        ) : (
          <>
          {err && <p className="mt-1.5 text-xs text-muted">{err}</p>}
          <button onClick={predict} disabled={busy} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-bold text-white active:scale-95">
            <Sparkles size={14} /> {busy ? "Thinking…" : "Predict the score"}
          </button>
          </>
        )}
      </div>

      {/* Team news */}
      <div className="rounded-2xl bg-surface-2 p-3">
        <p className="villa-label flex items-center gap-1.5">
          <Shirt size={12} /> Team news
        </p>
        {ours ? (
          <>
            <p className="mt-1.5 text-sm font-bold">
              Villa XI{ours.formation ? ` · ${ours.formation}` : ""}
            </p>
            <p className="mt-0.5 text-[0.82rem] leading-relaxed text-muted">{ours.starters.map((p) => p.name.split(" ").slice(-1)[0]).join(", ")}</p>
            {ours.subs.length > 0 && <p className="mt-1 text-[11px] text-faint">Bench: {ours.subs.slice(0, 9).join(", ")}</p>}
            {theirs && (
              <p className="mt-2 text-[11px] text-faint">
                {theirs.team}
                {theirs.formation ? ` (${theirs.formation})` : ""}: {theirs.starters.map((p) => p.name.split(" ").slice(-1)[0]).join(", ")}
              </p>
            )}
          </>
        ) : (
          <p className="mt-1.5 text-xs text-muted">{soon ? "Line-ups usually drop about an hour before kick-off — this updates by itself." : "Line-ups appear here about an hour before kick-off."}</p>
        )}
      </div>
    </div>
  );
}
