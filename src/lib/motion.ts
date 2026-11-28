export const DURATION_FAST = 150;
export const DURATION_BASE = 220;
export const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** A duration that collapses to zero under prefers-reduced-motion. */
export function motionMs(ms: number): number {
  return prefersReducedMotion() ? 0 : ms;
}
