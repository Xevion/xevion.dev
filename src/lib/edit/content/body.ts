import type { JSONContent } from "@tiptap/core";
import type { ApiError } from "#lib/errors.ts";

export type BodyDoc = JSONContent;

export const EMPTY_BODY: BodyDoc = { type: "doc" };

function isBlankParagraph(node: JSONContent): boolean {
  return node.type === "paragraph" && !node.content?.length;
}

/** True for a document with no blocks, or only the empty paragraph an editor starts with. */
export function isEmptyBody(doc: BodyDoc | null | undefined): boolean {
  const blocks = doc?.content ?? [];
  return (
    blocks.length === 0 || (blocks.length === 1 && isBlankParagraph(blocks[0]!))
  );
}

/** The document to send: an empty editor becomes `{ type: "doc" }`, which the server stores as no body. */
export function toWireBody(doc: BodyDoc): BodyDoc {
  return isEmptyBody(doc) ? EMPTY_BODY : doc;
}

/** The document to load into an editor, which needs one block even when the body has none. */
export function toEditorBody(doc: BodyDoc | null | undefined): BodyDoc {
  return isEmptyBody(doc)
    ? { type: "doc", content: [{ type: "paragraph" }] }
    : doc!;
}

function withoutIds(node: JSONContent): JSONContent {
  const { attrs, content, ...rest } = node;
  const next: JSONContent = { ...rest };
  if (attrs) {
    const others = Object.fromEntries(
      Object.entries(attrs).filter(([name]) => name !== "id"),
    );
    if (Object.keys(others).length > 0) next.attrs = others;
  }
  if (content) next.content = content.map(withoutIds);
  return next;
}

/**
 * A comparison key for a body that ignores block ids and treats every empty
 * document alike, so ids stamped on load never read as an edit.
 */
export function bodySignature(doc: BodyDoc): string {
  return JSON.stringify(isEmptyBody(doc) ? EMPTY_BODY : withoutIds(doc));
}

/** The `If-Match` value the content endpoint expects for a project last updated at `updatedAt`. */
export function contentEtag(updatedAt: string): string {
  return `"${new Date(updatedAt).getTime()}"`;
}

export function isPreconditionFailed(error: ApiError): boolean {
  return error.status === 412;
}
