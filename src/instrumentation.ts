import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "./sentry.shared";

/** Server + edge error reporting (Next.js calls this once when the server starts). */
export async function register() {
  Sentry.init(sentryOptions);
}

/** Errors thrown while rendering pages or running API routes on the server. */
export const onRequestError = Sentry.captureRequestError;
