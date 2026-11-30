"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/** Last-resort screen if the whole app crashes — reports it to Sentry and offers a reload. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <html lang="en-GB">
      <body style={{ background: "#1c1c1e", color: "#fff", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <p style={{ fontSize: 20, fontWeight: 700 }}>Something went wrong</p>
          <p style={{ opacity: 0.6, marginTop: 6 }}>It&apos;s been reported automatically.</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 18, background: "#0a84ff", color: "#fff", border: 0, borderRadius: 999, padding: "12px 22px", fontSize: 16, fontWeight: 600 }}>
            Reload LifeHub
          </button>
        </div>
      </body>
    </html>
  );
}
