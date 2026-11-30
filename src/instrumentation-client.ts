import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "./sentry.shared";

/** Browser/phone error reporting — runs before the app starts in the browser. */
Sentry.init({
  ...sentryOptions,
  // Ignore noise that isn't LifeHub's fault
  ignoreErrors: ["ResizeObserver loop", "Non-Error promise rejection captured", "Load failed", "NetworkError when attempting to fetch resource", "AbortError"],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

// After an update goes live, a page left open on the phone can try to load bits of the old version that no longer exist.
// When that happens, reload once into the new version instead of looking broken.
if (typeof window !== "undefined") {
  const isChunkError = (m: unknown) => /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String(m ?? ""));
  const reloadOnce = () => {
    try {
      const last = Number(sessionStorage.getItem("mlh.reloaded") ?? 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem("mlh.reloaded", String(Date.now()));
    } catch {
      /* ignore */
    }
    window.location.reload();
  };
  window.addEventListener("error", (e) => isChunkError(e.message) && reloadOnce());
  window.addEventListener("unhandledrejection", (e) => isChunkError((e.reason as Error)?.message ?? e.reason) && reloadOnce());
}
