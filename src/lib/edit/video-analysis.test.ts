import { describe, expect, it } from "vitest";
import { meanLuma, pickFrame } from "./video-analysis.ts";

describe("meanLuma", () => {
  it("is 0 for black and 255 for white pixels", () => {
    expect(meanLuma(new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255]))).toBe(
      0,
    );
    expect(
      meanLuma(new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255])),
    ).toBeCloseTo(255);
  });
});

describe("pickFrame", () => {
  it("takes the first frame that is not dark", () => {
    expect(pickFrame([4, 90, 200])).toBe(1);
  });

  it("falls back to the brightest when every frame is dark", () => {
    expect(pickFrame([3, 20, 9])).toBe(1);
  });

  it("is null without candidates", () => {
    expect(pickFrame([])).toBeNull();
  });
});
