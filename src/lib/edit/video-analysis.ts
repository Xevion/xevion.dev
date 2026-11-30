import { getLogger } from "@logtape/logtape";
import type { MediaMetadata } from "#lib/bindings/index.ts";

const logger = getLogger(["edit", "video-analysis"]);

export type VideoFacts = Pick<
  MediaMetadata,
  "hasAudio" | "width" | "height" | "duration"
>;

export interface VideoAnalysis {
  facts: VideoFacts;
  /** A representative frame as a JPEG, or null when no frame could be decoded. */
  poster: Blob | null;
}

const POSTER_MAX_WIDTH = 1280;
const POSTER_QUALITY = 0.85;
const ANALYSIS_TIMEOUT_MS = 30_000;
const LUMA_SAMPLE = 16;
// Frames darker than this (mean luma, 0-255) read as a fade-in or a black slate.
const DARK_LUMA = 28;
// Where to look for a frame, as fractions of the duration; the first non-dark one wins.
const POSTER_FRACTIONS = [0.1, 0.3, 0.5, 0.7, 0];

/** Mean Rec. 601 luma of RGBA pixel data. */
export function meanLuma(data: Uint8ClampedArray): number {
  const pixels = data.length / 4;
  if (pixels === 0) return 0;
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return sum / pixels;
}

/** The first candidate that is not dark, else the brightest one. Null for an empty list. */
export function pickFrame(lumas: number[]): number | null {
  if (lumas.length === 0) return null;
  const bright = lumas.findIndex((l) => l >= DARK_LUMA);
  if (bright !== -1) return bright;
  return lumas.indexOf(Math.max(...lumas));
}

function lumaOf(canvas: HTMLCanvasElement | OffscreenCanvas): number {
  const probe = document.createElement("canvas");
  probe.width = LUMA_SAMPLE;
  probe.height = LUMA_SAMPLE;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 255;
  ctx.drawImage(canvas, 0, 0, LUMA_SAMPLE, LUMA_SAMPLE);
  return meanLuma(ctx.getImageData(0, 0, LUMA_SAMPLE, LUMA_SAMPLE).data);
}

function toJpeg(
  canvas: HTMLCanvasElement | OffscreenCanvas,
): Promise<Blob | null> {
  if (canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({
      type: "image/jpeg",
      quality: POSTER_QUALITY,
    });
  }
  return new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", POSTER_QUALITY),
  );
}

async function analyse(file: Blob): Promise<VideoAnalysis> {
  const { ALL_FORMATS, BlobSource, CanvasSink, Input } =
    await import("mediabunny");
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(file),
  });
  try {
    const [video, audio] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);
    const duration = await input.computeDuration();
    const facts: VideoFacts = { hasAudio: audio !== null };
    if (Number.isFinite(duration) && duration > 0) facts.duration = duration;
    if (!video) return { facts, poster: null };

    const [width, height] = await Promise.all([
      video.getDisplayWidth(),
      video.getDisplayHeight(),
    ]);
    facts.width = width;
    facts.height = height;
    if (!(await video.canDecode())) return { facts, poster: null };

    const sink = new CanvasSink(video, {
      width: Math.min(POSTER_MAX_WIDTH, width),
    });
    const start = await video.getFirstTimestamp();
    const frames = [];
    for (const fraction of POSTER_FRACTIONS) {
      const wrapped = await sink.getCanvas(start + duration * fraction);
      if (!wrapped) continue;
      const luma = lumaOf(wrapped.canvas);
      frames.push({ canvas: wrapped.canvas, luma });
      if (luma >= DARK_LUMA) break;
    }
    const picked = pickFrame(frames.map((f) => f.luma));
    const poster =
      picked === null ? null : await toJpeg(frames[picked]!.canvas);
    return { facts, poster };
  } finally {
    input[Symbol.dispose]();
  }
}

/**
 * Reads a video's audio track, size and length and captures a poster frame, all in the browser.
 * Never throws: an unreadable file yields empty facts, so the upload proceeds unannotated.
 */
export async function analyzeVideo(file: Blob): Promise<VideoAnalysis> {
  const empty: VideoAnalysis = { facts: {}, poster: null };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      analyse(file),
      new Promise<VideoAnalysis>((resolve) => {
        timer = setTimeout(() => {
          logger.warn("Video analysis timed out", { bytes: file.size });
          resolve(empty);
        }, ANALYSIS_TIMEOUT_MS);
      }),
    ]);
  } catch (cause) {
    logger.warn("Video analysis failed", { cause: String(cause) });
    return empty;
  } finally {
    clearTimeout(timer);
  }
}
