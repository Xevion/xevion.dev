import { describe, expect, it } from "vitest";
import {
  FIT,
  MAX_SCALE,
  clampView,
  panBy,
  pinchView,
  settleView,
  toggleZoom,
  wheelScale,
  zoomAbout,
} from "./zoom.ts";

const viewport = { w: 1000, h: 800 };
const content = { w: 800, h: 500 };

// Screen position of a content-space offset under a view.
const project = (
  view: { scale: number; x: number; y: number },
  p: { x: number; y: number },
) => ({
  x: view.x + p.x * view.scale,
  y: view.y + p.y * view.scale,
});

describe("zoomAbout", () => {
  it("keeps the point under the cursor fixed", () => {
    const at = { x: 150, y: -60 };
    const v = zoomAbout(FIT, 3, at, viewport, content);
    // The content point that sat under `at` at fit is `at` itself.
    const after = project(v, at);
    expect(after.x).toBeCloseTo(at.x, 6);
    expect(after.y).toBeCloseTo(at.y, 6);
    expect(v.scale).toBe(3);
  });

  it("keeps the point fixed when zooming an already zoomed view", () => {
    const first = zoomAbout(FIT, 2, { x: 100, y: 40 }, viewport, content);
    const at = { x: -120, y: 30 };
    const underCursor = {
      x: (at.x - first.x) / first.scale,
      y: (at.y - first.y) / first.scale,
    };
    const second = zoomAbout(first, 4, at, viewport, content);
    const after = project(second, underCursor);
    expect(after.x).toBeCloseTo(at.x, 6);
    expect(after.y).toBeCloseTo(at.y, 6);
  });

  it("clamps to the zoom range and returns exactly to fit at the minimum", () => {
    expect(zoomAbout(FIT, 100, { x: 0, y: 0 }, viewport, content).scale).toBe(
      MAX_SCALE,
    );
    const zoomed = zoomAbout(FIT, 3, { x: 200, y: 0 }, viewport, content);
    expect(zoomAbout(zoomed, 0.2, { x: 0, y: 0 }, viewport, content)).toEqual(
      FIT,
    );
  });
});

describe("clampView", () => {
  it("lets the image be panned until a third of it is left on screen, not further", () => {
    const loose = clampView({ scale: 2, x: 1e6, y: 0 }, viewport, content);
    // 1600 wide in a 1000 viewport: keeps 30% of the smaller (1000) on screen.
    expect(loose.x).toBe((1600 + 1000) / 2 - 300);
    expect(loose.x).toBeGreaterThan(300);
  });
});

describe("settleView", () => {
  it("stops an overflowing axis with its edge on the viewport edge", () => {
    expect(settleView({ scale: 2, x: 5000, y: 0 }, viewport, content).x).toBe(
      300,
    );
  });

  it("recentres an axis the image still fits in", () => {
    expect(settleView({ scale: 1.2, x: 0, y: 900 }, viewport, content).y).toBe(
      0,
    );
  });

  it("returns exactly to fit at the minimum scale", () => {
    expect(settleView({ scale: 1, x: 40, y: 9 }, viewport, content)).toEqual(
      FIT,
    );
  });
});

describe("panBy", () => {
  it("cannot move the image off the viewport", () => {
    const zoomed = zoomAbout(FIT, 4, { x: 0, y: 0 }, viewport, content);
    const far = panBy(zoomed, -1e6, 1e6, viewport, content);
    expect(far.x).toBe(-((800 * 4 + 1000) / 2 - 300));
    expect(far.y).toBe((500 * 4 + 800) / 2 - 240);
  });
});

describe("wheelScale", () => {
  it("zooms in on negative deltas and out on positive ones", () => {
    expect(wheelScale(2, -100, 0, false)).toBeGreaterThan(2);
    expect(wheelScale(2, 100, 0, false)).toBeLessThan(2);
  });

  it("treats a ctrl pinch as far more sensitive than a wheel", () => {
    expect(wheelScale(2, -10, 0, true)).toBeGreaterThan(
      wheelScale(2, -10, 0, false),
    );
  });

  it("reads line-mode deltas as pixels", () => {
    expect(wheelScale(2, -3, 1, false)).toBeCloseTo(
      wheelScale(2, -48, 0, false),
      10,
    );
  });
});

describe("toggleZoom", () => {
  it("zooms in at the point from fit and back out from any zoom", () => {
    const zoomed = toggleZoom(FIT, { x: 100, y: 0 }, viewport, content);
    expect(zoomed.scale).toBe(2.5);
    expect(toggleZoom(zoomed, { x: 0, y: 0 }, viewport, content)).toEqual(FIT);
  });
});

describe("pinchView", () => {
  it("scales by the spread ratio and follows the midpoint", () => {
    const start = { view: FIT, mid: { x: 0, y: 0 }, dist: 100 };
    const v = pinchView(
      start,
      { mid: { x: 0, y: 0 }, dist: 300 },
      viewport,
      content,
    );
    expect(v.scale).toBe(3);
    const dragged = pinchView(
      start,
      { mid: { x: -40, y: 10 }, dist: 300 },
      viewport,
      content,
    );
    expect(dragged.x).toBe(-40);
    expect(dragged.y).toBe(10);
  });
});
