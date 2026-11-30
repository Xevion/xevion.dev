/** Mirrors the write-path rule in `validate.ts`: only these schemes survive a save. */
export const LINK_SCHEME = /^(https?:\/\/|mailto:)/i;

export type LinkInput =
  | { kind: "remove" }
  | { kind: "keep" }
  | { kind: "set"; href: string }
  | { kind: "invalid" };

/** What applying the text typed into the link field should do to a link currently set to `current`. */
export function resolveLinkInput(input: string, current: string): LinkInput {
  const href = input.trim();
  if (href === "") return { kind: "remove" };
  if (href === current) return { kind: "keep" };
  if (!LINK_SCHEME.test(href)) return { kind: "invalid" };
  return { kind: "set", href };
}
