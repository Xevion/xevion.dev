import { OverlayScrollbars } from "overlayscrollbars";

let holders = 0;
let restore: (() => void) | null = null;

function lock(): () => void {
  // The body is scrolled by OverlayScrollbars on <html>, so a plain overflow rule on <body>
  // would be overridden; the lock goes through its options.
  const os = OverlayScrollbars(document.body);
  if (!os) {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => (html.style.overflow = before);
  }
  const before = os.options().overflow.y;
  os.options({ overflow: { y: "hidden" } });
  return () => os.options({ overflow: { y: before } });
}

/** Freezes page scrolling until the returned release runs; nested locks share one freeze. */
export function lockPageScroll(): () => void {
  if (holders++ === 0) restore = lock();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--holders === 0) {
      restore?.();
      restore = null;
    }
  };
}
