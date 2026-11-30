import type { ApiProjectMedia } from "#lib/bindings/index.ts";

/** Clips shorter than this loop; longer ones play through once. */
export const SHORT_CLIP_SEC = 15;
const FALLBACK_ASPECT = 16 / 10;

export const shouldLoop = (durationSec: number): boolean =>
  durationSec > 0 && durationSec < SHORT_CLIP_SEC;

export type AudioState = "yes" | "no" | "unknown";

export function audioState(media: ApiProjectMedia): AudioState {
  const has = media.metadata?.hasAudio;
  return has === undefined ? "unknown" : has ? "yes" : "no";
}

/** Videos the browser has not yet measured, or that have no poster frame. */
export function needsAnalysis(media: ApiProjectMedia): boolean {
  return (
    media.mediaType === "video" &&
    (media.metadata?.hasAudio === undefined || !media.variants.poster)
  );
}

/** Natural width over height, or null when nothing in the record says. */
export function naturalAspect(media: ApiProjectMedia): number | null {
  const { variants, metadata } = media;
  if (media.mediaType === "video") {
    const w = metadata?.width ?? variants.poster?.width;
    const h = metadata?.height ?? variants.poster?.height;
    return w && h ? w / h : null;
  }
  const v =
    variants.medium ?? variants.full ?? variants.thumb ?? variants.original;
  return v ? v.width / v.height : null;
}

/** The aspect a strip tile reserves: extreme shapes are bounded so the row stays even. */
export function tileAspect(media: ApiProjectMedia): number {
  const natural = naturalAspect(media) ?? FALLBACK_ASPECT;
  return Math.min(2.2, Math.max(0.7, natural));
}

/** `m:ss`, or `h:mm:ss` from an hour up. */
export function formatClock(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export interface AudioProbe {
  /** Firefox: `video.mozHasAudio`. */
  mozHasAudio?: unknown;
  /** Safari: `video.audioTracks.length`. */
  audioTrackCount?: unknown;
  /** Chromium: `video.webkitAudioDecodedByteCount`, which only grows once playback runs. */
  decodedBytes?: unknown;
  playedSec: number;
}

const CHROMIUM_SILENCE_SEC = 2;

/** Whether a video has audio according to what the browser exposes, undefined while unknown. */
export function audioFromProbe(probe: AudioProbe): boolean | undefined {
  if (typeof probe.mozHasAudio === "boolean") return probe.mozHasAudio;
  if (typeof probe.audioTrackCount === "number") {
    return probe.audioTrackCount > 0;
  }
  if (typeof probe.decodedBytes === "number") {
    if (probe.decodedBytes > 0) return true;
    return probe.playedSec >= CHROMIUM_SILENCE_SEC ? false : undefined;
  }
  return undefined;
}
