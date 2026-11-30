"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { readPlace } from "@/lib/weather";

/** Builds the Scriptable script for the iPhone Home Screen / Lock Screen widget, with Jack's private link baked in. */
function script(feed: string, app: string) {
  return `// LifeHub widget — made by LifeHub. Paste into Scriptable, then add a Scriptable widget and pick this script.
const FEED = "${feed}";
const APP = "${app}";
const CLARET = new Color("#670E36"), SKY = new Color("#95BFE5");

let lines = [];
try {
  const r = new Request(FEED);
  r.timeoutInterval = 15;
  lines = (await r.loadJSON()).lines || [];
} catch (e) {
  lines = ["Couldn't reach LifeHub — check your signal."];
}

const fam = config.widgetFamily || "medium";
const w = new ListWidget();
w.url = APP;
w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

if (fam.startsWith("accessory")) {
  // Lock Screen: just the most useful line
  const t = w.addText((lines.find((l) => l.startsWith("⚽")) || lines[0] || "LifeHub").slice(0, 60));
  t.font = Font.semiboldSystemFont(12);
  t.minimumScaleFactor = 0.7;
  Script.setWidget(w);
  Script.complete();
  return;
}

const g = new LinearGradient();
g.colors = [CLARET, new Color("#1c1c1e")];
g.locations = [0, 1];
w.backgroundGradient = g;
w.setPadding(14, 14, 12, 14);

const head = w.addStack();
head.centerAlignContent();
const dot = head.addText("▦ ");
dot.textColor = SKY;
dot.font = Font.boldSystemFont(14);
const title = head.addText("LifeHub");
title.textColor = Color.white();
title.font = Font.boldSystemFont(14);
head.addSpacer();
const time = head.addDate(new Date());
time.applyTimeStyle();
time.textColor = new Color("#ffffff", 0.6);
time.font = Font.mediumSystemFont(11);

w.addSpacer(8);
const max = fam === "small" ? 3 : fam === "large" ? 9 : 5;
for (const l of lines.slice(0, max)) {
  const t = w.addText(l);
  t.textColor = Color.white();
  t.font = Font.mediumSystemFont(fam === "small" ? 11 : 12.5);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.75;
  w.addSpacer(3);
}
w.addSpacer();

if (config.runsInWidget) Script.setWidget(w);
else await w.presentMedium();
Script.complete();
`;
}

export function WidgetView() {
  const [code, setCode] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const sb = createClient();
      if (!(await sb.auth.getUser()).data.user) return setLocked(true);
      let { data } = await sb.from("health_tokens").select("token").maybeSingle();
      if (!data) data = (await sb.from("health_tokens").insert({}).select("token").single()).data;
      if (!data?.token) return;
      const p = readPlace() ?? { lat: 52.71, lon: -2.75 };
      const feed = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/today?token=${data.token}&format=json&lat=${p.lat.toFixed(3)}&lon=${p.lon.toFixed(3)}`;
      setCode(script(feed, window.location.origin));
    })();
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="card p-5">
        <p className="font-bold">What you get</p>
        <p className="mt-1 text-sm text-muted">
          A LifeHub widget on your iPhone Home Screen (and Lock Screen) in Villa colours: weather, what&apos;s on today, the next Villa match, steps, dinner, car dates and house jobs. It refreshes about every 30 minutes and opens LifeHub when you tap it.
        </p>
      </section>

      <section className="card p-5">
        <p className="font-bold">1. Get the free Scriptable app</p>
        <a href="https://apps.apple.com/gb/app/scriptable/id1405459188" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
          Scriptable on the App Store <ExternalLink size={14} />
        </a>
      </section>

      <section className="card p-5">
        <p className="font-bold">2. Copy your widget code</p>
        <p className="mt-1 text-sm text-muted">It has your private LifeHub link inside — don&apos;t share it.</p>
        <button
          className="btn btn-primary mt-3 w-full"
          disabled={!code}
          onClick={async () => {
            if (!code) return;
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          }}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied!" : code ? "Copy widget code" : locked ? "Unlock LifeHub with your PIN first" : "Getting your link…"}
        </button>
      </section>

      <section className="card p-5">
        <p className="font-bold">3. Paste it into Scriptable</p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>
            Open <b className="text-ink">Scriptable</b> → tap <b className="text-ink">+</b> (top right).
          </li>
          <li>Tap the empty page and paste. Tap the title at the top and call it <b className="text-ink">LifeHub</b>.</li>
          <li>
            Tap <b className="text-ink">▶︎</b> to preview it, then <b className="text-ink">Done</b>.
          </li>
        </ol>
      </section>

      <section className="card p-5">
        <p className="font-bold">4. Add it to your Home Screen</p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>Press and hold an empty space on your Home Screen → <b className="text-ink">Edit</b> → <b className="text-ink">Add Widget</b>.</li>
          <li>
            Search <b className="text-ink">Scriptable</b>, pick the <b className="text-ink">medium</b> size → <b className="text-ink">Add Widget</b>.
          </li>
          <li>
            Tap the new widget → <b className="text-ink">Script</b> → <b className="text-ink">LifeHub</b>. Done.
          </li>
        </ol>
        <p className="mt-3 text-xs text-faint">Lock Screen too: press and hold the Lock Screen → Customise → Lock Screen → add a Scriptable widget → pick LifeHub. It shows the next match or your top line.</p>
      </section>
    </div>
  );
}
