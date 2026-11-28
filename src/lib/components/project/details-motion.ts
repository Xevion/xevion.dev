import { DURATION_BASE, EASING, prefersReducedMotion } from "#lib/motion.ts";

interface Run {
  animations: Animation[];
  opening: boolean;
}

const runs = new WeakMap<HTMLDetailsElement, Run>();

/**
 * Expands and collapses `.rd-details` blocks smoothly in browsers without
 * `interpolate-size` (Firefox, Safari). Chromium animates them in pure CSS
 * through `::details-content`, so this stands down there. Clicks on a summary
 * are intercepted and the `open` attribute is toggled around a Web Animations
 * height tween; keyboard activation, find-in-page auto-open and the no-JS
 * state stay native.
 */
export function detailsMotion(node: HTMLElement) {
  if (
    typeof CSS !== "undefined" &&
    CSS.supports("interpolate-size", "allow-keywords")
  ) {
    return;
  }

  function onClick(event: MouseEvent) {
    if (event.defaultPrevented || prefersReducedMotion()) return;
    const summary = (event.target as Element | null)?.closest("summary");
    const details = summary?.parentElement;
    if (
      !summary ||
      !(details instanceof HTMLDetailsElement) ||
      !details.classList.contains("rd-details") ||
      !node.contains(details)
    ) {
      return;
    }
    const body = details.querySelector<HTMLElement>(
      ":scope > .rd-details-body",
    );
    if (!body) return;

    event.preventDefault();
    toggle(details, summary, body);
  }

  node.addEventListener("click", onClick);
  return () => node.removeEventListener("click", onClick);
}

function toggle(
  details: HTMLDetailsElement,
  summary: Element,
  body: HTMLElement,
) {
  const previous = runs.get(details);
  const opening = previous ? !previous.opening : !details.open;

  const fromHeight = details.getBoundingClientRect().height;
  const fromOpacity = previous
    ? Number.parseFloat(getComputedStyle(body).opacity)
    : opening
      ? 0
      : 1;
  previous?.animations.forEach((animation) => animation.cancel());

  details.open = true;
  const frame = details.getBoundingClientRect().height - details.clientHeight;
  const openHeight = details.getBoundingClientRect().height;
  const closedHeight = summary.getBoundingClientRect().height + frame;
  const toHeight = opening ? openHeight : closedHeight;

  const options: KeyframeAnimationOptions = {
    duration: DURATION_BASE,
    easing: EASING,
    fill: "forwards",
  };
  const animations = [
    details.animate({ height: [`${fromHeight}px`, `${toHeight}px`] }, options),
    body.animate({ opacity: [fromOpacity, opening ? 1 : 0] }, options),
  ];
  runs.set(details, { animations, opening });

  void Promise.all(animations.map((animation) => animation.finished)).then(
    () => {
      if (runs.get(details)?.animations !== animations) return;
      runs.delete(details);
      details.open = opening;
      animations.forEach((animation) => animation.cancel());
    },
    () => {},
  );
}
