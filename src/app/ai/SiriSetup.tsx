"use client";

import { Check, Copy, Mic } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

/** "Hey Siri, LifeHub" — copy your private link and build a 5-step Shortcut. */
export function SiriButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-sm font-semibold active:scale-95">
        <Mic size={15} /> Use with Siri
      </button>
      <SiriSetup open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function SiriSetup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (!open || url) return;
    (async () => {
      const sb = createClient();
      if (!(await sb.auth.getUser()).data.user) return setLocked(true);
      let { data } = await sb.from("health_tokens").select("token").maybeSingle();
      if (!data) data = (await sb.from("health_tokens").insert({}).select("token").single()).data;
      if (data?.token) setUrl(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/siri?token=${data.token}`);
    })();
  }, [open, url]);

  return (
    <Sheet open={open} title="Hey Siri, LifeHub" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p className="text-muted">
          Talk to LifeHub without opening it — from the lock screen, in the car or on your Apple Watch. Say <b className="text-ink">&ldquo;Hey Siri, LifeHub&rdquo;</b>, then anything: &ldquo;add milk to the shopping&rdquo;, &ldquo;when do Villa play?&rdquo;, &ldquo;what bills are due?&rdquo; — Siri reads the answer out.
        </p>

        <div className="rounded-2xl bg-surface-2 p-3">
          <p className="mb-1 text-xs font-semibold text-muted">Your private Siri link (keep it to yourself)</p>
          <p className="break-all font-mono text-xs">{url ?? (locked ? "Unlock LifeHub with your PIN first, then open this again." : "Creating…")}</p>
          <button
            className="btn btn-primary mt-2 w-full"
            disabled={!url}
            onClick={async () => {
              if (!url) return;
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied!" : "Copy link"}
          </button>
        </div>

        <p className="font-semibold">Set it up once (about 2 minutes)</p>
        <ol className="list-decimal space-y-2.5 pl-5">
          <li>
            Tap <b>Copy link</b> above.
          </li>
          <li>
            Open the <b>Shortcuts</b> app → <b>+</b> (top right). Tap the name at the top and call it <b>LifeHub</b> — that&apos;s what you&apos;ll say to Siri.
          </li>
          <li>
            Add <b>Dictate Text</b>. (Tap it and set &ldquo;Stop Listening&rdquo; to <b>After Pause</b>.)
          </li>
          <li>
            Add <b>Get Contents of URL</b> → paste your link → tap the arrow → Method <b>POST</b> → Request Body <b>JSON</b> → <b>Add new field</b> → Text → key <code>text</code>, value = <b>Dictated Text</b>.
          </li>
          <li>
            Add <b>Speak Text</b> → it fills in <b>Contents of URL</b> automatically. Tap <b>Done</b>.
          </li>
        </ol>
        <p className="rounded-2xl bg-surface-2 p-3 text-xs text-muted">
          Try it: <b className="text-ink">&ldquo;Hey Siri, LifeHub&rdquo;</b> … <b className="text-ink">&ldquo;Remind me to ring Mum tomorrow at 6&rdquo;</b>. It goes straight into your LifeHub calendar. The first time, tap <b>Allow</b> when Shortcuts asks to connect to LifeHub. It also works on your Apple Watch.
        </p>
        <p className="text-xs text-faint">This link uses the same private code as your Apple Health link. If it ever leaks, ask Claude to make a new one.</p>
      </div>
    </Sheet>
  );
}
