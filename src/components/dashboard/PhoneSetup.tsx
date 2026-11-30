"use client";

import Link from "next/link";
import { BellRing, Share, X } from "lucide-react";
import { useEffect, useState } from "react";

const HIDE = "mlh.phonesetup.hidden";

/**
 * Nudge on the iPhone until notifications actually work there:
 * 1) add LifeHub to the Home Screen (Apple only allows notifications from Home Screen apps),
 * 2) then switch notifications on. Hidden for 5 days when dismissed; gone once they're on.
 */
export function PhoneSetup() {
  const [step, setStep] = useState<"install" | "enable" | "blocked" | null>(null);

  useEffect(() => {
    try {
      const hiddenAt = Number(localStorage.getItem(HIDE) ?? 0);
      if (Date.now() - hiddenAt < 5 * 864e5) return;
    } catch {
      /* ignore */
    }
    const isPhone = /iPhone|iPad|iPod|Android/.test(navigator.userAgent);
    if (!isPhone) return;
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isIOS && !standalone) return setStep("install");
    if (!("Notification" in window)) return;
    if (Notification.permission === "denied") return setStep("blocked");
    (async () => {
      const reg = await navigator.serviceWorker?.getRegistration("/");
      const sub = await reg?.pushManager?.getSubscription();
      if (!sub) setStep("enable");
    })().catch(() => {});
  }, []);

  if (!step) return null;
  const hide = () => {
    try {
      localStorage.setItem(HIDE, String(Date.now()));
    } catch {
      /* ignore */
    }
    setStep(null);
  };

  return (
    <section className="card relative mb-5 flex items-start gap-3.5 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-[0.9rem] bg-accent text-white">{step === "install" ? <Share size={20} /> : <BellRing size={20} />}</span>
      <div className="min-w-0 flex-1 pr-6">
        {step === "install" ? (
          <>
            <p className="font-bold">Get LifeHub on your Home Screen</p>
            <p className="mt-0.5 text-sm text-muted">
              Tap <b className="text-ink">Share</b> <Share size={13} className="inline align-[-2px]" /> at the bottom of Safari → <b className="text-ink">Add to Home Screen</b>. Then open LifeHub from the new icon — it goes full-screen and can send you notifications.
            </p>
          </>
        ) : step === "enable" ? (
          <>
            <p className="font-bold">Turn on notifications</p>
            <p className="mt-0.5 text-sm text-muted">Morning briefing, bills, bins, kick-offs and Villa goals — straight to your phone.</p>
            <Link href="/settings#notifications" className="mt-2.5 inline-flex h-9 items-center rounded-full bg-accent px-4 text-sm font-bold text-white">
              Switch them on
            </Link>
          </>
        ) : (
          <>
            <p className="font-bold">Notifications are blocked</p>
            <p className="mt-0.5 text-sm text-muted">
              On your iPhone: <b className="text-ink">Settings → Notifications → LifeHub → Allow Notifications</b>. Then come back here.
            </p>
          </>
        )}
      </div>
      <button onClick={hide} aria-label="Hide for now" className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full text-faint hover:text-ink">
        <X size={16} />
      </button>
    </section>
  );
}
