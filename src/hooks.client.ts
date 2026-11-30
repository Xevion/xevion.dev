import type { HandleClientError } from "@sveltejs/kit/hooks";
import posthog from "posthog-js";
import "#lib/logger.ts";

export const handleError: HandleClientError = ({ kind, error }) => {
  if (import.meta.env.DEV) console.error(error);
  if (kind === "unknown") posthog.captureException(error);
};
