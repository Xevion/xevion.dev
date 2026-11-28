/**
 * Attachment that fades an image in once it has loaded. Images that are already complete when
 * the action attaches (cached or loaded before hydration) are left untouched.
 * Styling lives on the `data-pending` and `data-reveal` attributes.
 */
export function revealOnLoad(img: HTMLImageElement) {
  if (img.complete) return;

  img.dataset.pending = "";
  const reveal = () => {
    delete img.dataset.pending;
    img.dataset.reveal = "";
  };
  img.addEventListener("load", reveal, { once: true });
  img.addEventListener("error", reveal, { once: true });

  return () => {
    img.removeEventListener("load", reveal);
    img.removeEventListener("error", reveal);
  };
}
