/** Pan and zoom of an image about its own centre: screen = centre + translate + scale * offset. */
export interface View {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export const FIT: View = { scale: 1, x: 0, y: 0 };
export const MIN_SCALE = 1;
export const MAX_SCALE = 8;
export const DOUBLE_TAP_SCALE = 2.5;

const LINE_PX = 16;
const WHEEL_RATE = 0.0016;
const PINCH_WHEEL_RATE = 0.01;
const STEP = 1.4;

export const clampScale = (scale: number): number =>
  Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

// While zooming or dragging, this share of the smaller of image and viewport must stay on screen.
const KEEP_VISIBLE = 0.3;

const bounded = (view: View, lx: number, ly: number): View => ({
  scale: view.scale,
  x: Math.min(lx, Math.max(-lx, view.x)),
  y: Math.min(ly, Math.max(-ly, view.y)),
});

/**
 * Keeps part of the scaled image on screen, loosely enough that zooming about a point never has
 * to shift it. Fit is always the origin.
 */
export function clampView(view: View, viewport: Size, content: Size): View {
  const scale = clampScale(view.scale);
  if (scale === MIN_SCALE) return FIT;
  const limit = (viewportPx: number, contentPx: number) => {
    const scaled = contentPx * scale;
    return Math.max(
      0,
      (scaled + viewportPx) / 2 - Math.min(scaled, viewportPx) * KEEP_VISIBLE,
    );
  };
  return bounded(
    { ...view, scale },
    limit(viewport.w, content.w),
    limit(viewport.h, content.h),
  );
}

/**
 * The resting view after a pan: an axis the image overflows stops with its edge on the viewport
 * edge, and one it fits in is centred.
 */
export function settleView(view: View, viewport: Size, content: Size): View {
  const scale = clampScale(view.scale);
  if (scale === MIN_SCALE) return FIT;
  const limit = (viewportPx: number, contentPx: number) =>
    Math.max(0, (contentPx * scale - viewportPx) / 2);
  return bounded(
    { ...view, scale },
    limit(viewport.w, content.w),
    limit(viewport.h, content.h),
  );
}

/** Rescales so the point `at` (relative to the image centre, in screen px) stays under itself. */
export function zoomAbout(
  view: View,
  scale: number,
  at: Point,
  viewport: Size,
  content: Size,
): View {
  const next = clampScale(scale);
  const ratio = next / view.scale;
  return clampView(
    {
      scale: next,
      x: at.x - (at.x - view.x) * ratio,
      y: at.y - (at.y - view.y) * ratio,
    },
    viewport,
    content,
  );
}

export function panBy(
  view: View,
  dx: number,
  dy: number,
  viewport: Size,
  content: Size,
): View {
  return clampView(
    { ...view, x: view.x + dx, y: view.y + dy },
    viewport,
    content,
  );
}

/** The scale a wheel event asks for; `pinch` is a ctrl+wheel trackpad pinch, which reports small deltas. */
export function wheelScale(
  scale: number,
  deltaY: number,
  deltaMode: number,
  pinch: boolean,
): number {
  const px = deltaMode === 1 ? deltaY * LINE_PX : deltaY;
  return clampScale(
    scale * Math.exp(-px * (pinch ? PINCH_WHEEL_RATE : WHEEL_RATE)),
  );
}

/** One keyboard step in or out. */
export function stepScale(scale: number, direction: 1 | -1): number {
  return clampScale(direction === 1 ? scale * STEP : scale / STEP);
}

/** Fit zooms to the tap point; any zoomed state returns to fit. */
export function toggleZoom(
  view: View,
  at: Point,
  viewport: Size,
  content: Size,
): View {
  return view.scale > MIN_SCALE
    ? FIT
    : zoomAbout(view, DOUBLE_TAP_SCALE, at, viewport, content);
}

/** The view for a two-finger gesture, given the view and finger midpoint/spread when it began. */
export function pinchView(
  start: { view: View; mid: Point; dist: number },
  now: { mid: Point; dist: number },
  viewport: Size,
  content: Size,
): View {
  const zoomed = zoomAbout(
    start.view,
    start.view.scale * (now.dist / start.dist),
    start.mid,
    viewport,
    content,
  );
  return clampView(
    {
      ...zoomed,
      x: zoomed.x + now.mid.x - start.mid.x,
      y: zoomed.y + now.mid.y - start.mid.y,
    },
    viewport,
    content,
  );
}
