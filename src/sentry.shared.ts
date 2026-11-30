/**
 * Sentry — tells Claude/Jack when something in LifeHub crashes (Sentry org "lifehub-ay", project "lifehub", EU data region).
 * Errors only: no session recording, no personal details, no performance tracing (keeps it on the free plan).
 * The DSN is a public client key (safe to ship in the app).
 */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN ?? "https://1d380faad093ff22cf0a1297d7bd1d95@o4512521483517952.ingest.de.sentry.io/4512521764012112";

export const sentryOptions = {
  dsn: SENTRY_DSN,
  enabled: process.env.NODE_ENV === "production",
  environment: process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV ?? "production",
  sendDefaultPii: false,
  tracesSampleRate: 0,
};
