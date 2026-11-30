import { chrome } from "#lib/edit/content/chrome.svelte.ts";
import { keyboardInset } from "#lib/edit/content/viewport.ts";

/** Live window facts the floating controls position against. */
export const viewport = $state({ keyboard: 0, compact: false });

/** Starts tracking the on-screen keyboard and whether the layout is touch or narrow; returns the stop function. */
export function trackViewport(): () => void {
  const vv = window.visualViewport;
  const compact = window.matchMedia("(pointer: coarse), (max-width: 767px)");
  const update = () => {
    viewport.compact = compact.matches;
    viewport.keyboard = vv ? keyboardInset(window.innerHeight, vv) : 0;
  };
  update();
  vv?.addEventListener("resize", update);
  vv?.addEventListener("scroll", update);
  window.addEventListener("resize", update);
  compact.addEventListener("change", update);
  return () => {
    vv?.removeEventListener("resize", update);
    vv?.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
    compact.removeEventListener("change", update);
  };
}

/** The part of the screen no fixed bar or keyboard covers, as a rect floating panels may use. */
export function visibleRect() {
  const vv = window.visualViewport;
  const height = vv?.height ?? window.innerHeight;
  const bars = chrome.toolbar + (viewport.keyboard > 0 ? 0 : chrome.bottomBar);
  return {
    x: 0,
    y: vv?.offsetTop ?? 0,
    width: vv?.width ?? window.innerWidth,
    height: Math.max(0, height - bars),
  };
}
