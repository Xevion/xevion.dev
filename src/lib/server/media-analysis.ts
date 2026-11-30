import { type } from "arktype";
import type { MediaMetadata } from "#lib/bindings/index.ts";

const MAX_DIMENSION = 16384;
const MAX_DURATION_SEC = 24 * 3600;

/** What the browser measured about a video before upload. Every field is optional. */
const VideoAnalysis = type({
  "hasAudio?": "boolean",
  "width?": `1 <= number.integer <= ${MAX_DIMENSION}`,
  "height?": `1 <= number.integer <= ${MAX_DIMENSION}`,
  "duration?": `0 <= number <= ${MAX_DURATION_SEC}`,
});

export type VideoAnalysis = typeof VideoAnalysis.infer;

export type AnalysisResult =
  | { ok: true; value: VideoAnalysis }
  | { ok: false; message: string };

/** Validates the client-reported analysis, rounding the duration to milliseconds. */
export function parseAnalysis(raw: unknown): AnalysisResult {
  const result = VideoAnalysis(raw);
  if (result instanceof type.errors) {
    return { ok: false, message: result.summary };
  }
  const value: VideoAnalysis = { ...result };
  if (value.duration !== undefined) {
    value.duration = Math.round(value.duration * 1000) / 1000;
  }
  return { ok: true, value };
}

/** The same, from a multipart form field carrying JSON. A missing field is an empty analysis. */
export function parseAnalysisField(
  field: FormDataEntryValue | null,
): AnalysisResult {
  if (field === null || field === "") return { ok: true, value: {} };
  if (typeof field !== "string") {
    return { ok: false, message: "metadata must be a JSON string" };
  }
  try {
    return parseAnalysis(JSON.parse(field));
  } catch {
    return { ok: false, message: "metadata is not valid JSON" };
  }
}

/** Analysis fields overwrite the stored ones; label, caption and the rest are kept. */
export function mergeAnalysis(
  existing: MediaMetadata | null | undefined,
  analysis: VideoAnalysis,
): MediaMetadata | null {
  const merged = { ...existing, ...analysis };
  return Object.keys(merged).length > 0 ? merged : null;
}
