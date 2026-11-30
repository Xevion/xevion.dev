export interface VisualViewportLike {
  height: number;
  offsetTop: number;
}

/** Below this, the gap is browser chrome rather than an on-screen keyboard. */
const KEYBOARD_MIN_PX = 120;

/** How far the on-screen keyboard covers the bottom of the layout viewport. */
export function keyboardInset(
  layoutHeight: number,
  viewport: VisualViewportLike,
): number {
  const covered = Math.round(
    layoutHeight - viewport.height - viewport.offsetTop,
  );
  return covered >= KEYBOARD_MIN_PX ? covered : 0;
}
