import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "./sentry.shared";

/** Browser/phone error reporting — runs before the app starts in the browser. */
Sentry.init({
  ...sentryOptions,
  // Ignore noise that isn't LifeHub's fault
  ignoreErrors: ["ResizeObserver loop", "Non-Error promise rejection captured", "Load failed", "NetworkError when attempting to fetch resource", "AbortError"],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
