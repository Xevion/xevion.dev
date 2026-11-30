import { describe, expect, it } from "vitest";
import {
  mergeAnalysis,
  parseAnalysis,
  parseAnalysisField,
} from "./media-analysis.ts";

describe("parseAnalysis", () => {
  it("accepts a complete analysis and rounds the duration to milliseconds", () => {
    expect(
      parseAnalysis({
        hasAudio: false,
        width: 1920,
        height: 1080,
        duration: 12.34567,
      }),
    ).toEqual({
      ok: true,
      value: { hasAudio: false, width: 1920, height: 1080, duration: 12.346 },
    });
  });

  it.each([
    ["a fractional width", { width: 12.5 }],
    ["a zero height", { height: 0 }],
    ["an absurd width", { width: 1_000_000 }],
    ["a negative duration", { duration: -1 }],
    ["a duration beyond a day", { duration: 100_000 }],
    ["a non-boolean hasAudio", { hasAudio: "yes" }],
  ])("rejects %s", (_name, input) => {
    expect(parseAnalysis(input).ok).toBe(false);
  });
});

describe("parseAnalysisField", () => {
  it("treats a missing field as an empty analysis", () => {
    expect(parseAnalysisField(null)).toEqual({ ok: true, value: {} });
  });

  it("rejects malformed JSON and file parts", () => {
    expect(parseAnalysisField("{nope").ok).toBe(false);
    expect(parseAnalysisField(new File([], "m.json")).ok).toBe(false);
  });
});

describe("mergeAnalysis", () => {
  it("keeps editorial fields and overwrites measured ones", () => {
    expect(
      mergeAnalysis(
        { label: "Demo", hasAudio: true },
        { hasAudio: false, width: 640 },
      ),
    ).toEqual({ label: "Demo", hasAudio: false, width: 640 });
  });

  it("stays null when there is nothing to store", () => {
    expect(mergeAnalysis(null, {})).toBeNull();
  });
});
