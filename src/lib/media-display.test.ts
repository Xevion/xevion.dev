import { describe, expect, it } from "vitest";
import type { ApiProjectMedia } from "#lib/bindings/index.ts";
import {
  audioFromProbe,
  audioState,
  formatClock,
  needsAnalysis,
  shouldLoop,
  tileAspect,
} from "./media-display.ts";

const video = (
  metadata?: ApiProjectMedia["metadata"],
  poster = false,
): ApiProjectMedia => ({
  id: "v",
  displayOrder: 0,
  mediaType: "video",
  variants: poster ? { poster: { url: "p", width: 1280, height: 720 } } : {},
  metadata,
});

describe("audioState", () => {
  it("distinguishes silent from unmeasured", () => {
    expect(audioState(video({ hasAudio: false }))).toBe("no");
    expect(audioState(video({ hasAudio: true }))).toBe("yes");
    expect(audioState(video())).toBe("unknown");
  });
});

describe("needsAnalysis", () => {
  it("wants videos missing either the audio fact or the poster", () => {
    expect(needsAnalysis(video({ hasAudio: true }, true))).toBe(false);
    expect(needsAnalysis(video({ hasAudio: true }))).toBe(true);
    expect(needsAnalysis(video(undefined, true))).toBe(true);
  });
});

describe("audioFromProbe", () => {
  it("trusts Firefox and Safari answers immediately", () => {
    expect(audioFromProbe({ mozHasAudio: false, playedSec: 0 })).toBe(false);
    expect(audioFromProbe({ audioTrackCount: 1, playedSec: 0 })).toBe(true);
  });

  it("waits for Chromium to decode audio before calling a video silent", () => {
    expect(audioFromProbe({ decodedBytes: 0, playedSec: 0.5 })).toBeUndefined();
    expect(audioFromProbe({ decodedBytes: 0, playedSec: 3 })).toBe(false);
    expect(audioFromProbe({ decodedBytes: 4096, playedSec: 0.2 })).toBe(true);
  });

  it("stays unknown when the browser exposes nothing", () => {
    expect(audioFromProbe({ playedSec: 10 })).toBeUndefined();
  });
});

describe("tileAspect", () => {
  it("bounds extreme shapes and falls back when the shape is unknown", () => {
    expect(tileAspect(video({ width: 3000, height: 100 }))).toBe(2.2);
    expect(tileAspect(video({ width: 100, height: 3000 }))).toBe(0.7);
    expect(tileAspect(video())).toBeCloseTo(1.6);
  });
});

describe("formatClock and shouldLoop", () => {
  it("formats minutes and hours and survives NaN", () => {
    expect(formatClock(5.9)).toBe("0:05");
    expect(formatClock(75)).toBe("1:15");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(Number.NaN)).toBe("0:00");
  });

  it("loops only short, known clips", () => {
    expect(shouldLoop(0)).toBe(false);
    expect(shouldLoop(8)).toBe(true);
    expect(shouldLoop(40)).toBe(false);
  });
});
