import { describe, expect, it } from "vitest";
import {
  EMPTY_BODY,
  bodySignature,
  contentEtag,
  isEmptyBody,
  toEditorBody,
  toWireBody,
  type BodyDoc,
} from "./body.ts";

const para = (text?: string, id?: string): BodyDoc => ({
  type: "paragraph",
  ...(id ? { attrs: { id } } : {}),
  ...(text ? { content: [{ type: "text", text }] } : {}),
});
const doc = (...content: BodyDoc[]): BodyDoc => ({ type: "doc", content });

describe("empty bodies", () => {
  it("treats a doc with no blocks and the editor's blank paragraph as empty", () => {
    expect(isEmptyBody(null)).toBe(true);
    expect(isEmptyBody(EMPTY_BODY)).toBe(true);
    expect(isEmptyBody(doc(para()))).toBe(true);
    expect(isEmptyBody(doc(para("x")))).toBe(false);
    expect(isEmptyBody(doc(para(), para()))).toBe(false);
    expect(isEmptyBody(doc({ type: "horizontalRule" }))).toBe(false);
  });

  it("sends an empty editor as a bare doc and everything else untouched", () => {
    expect(toWireBody(doc(para()))).toBe(EMPTY_BODY);
    const full = doc(para("kept"));
    expect(toWireBody(full)).toBe(full);
  });
});

describe("toEditorBody", () => {
  it("gives an empty body the one blank paragraph an editor needs", () => {
    expect(toEditorBody(EMPTY_BODY)).toEqual(doc(para()));
    expect(toEditorBody(null)).toEqual(doc(para()));
    const full = doc(para("kept"));
    expect(toEditorBody(full)).toBe(full);
  });
});

describe("bodySignature", () => {
  it("ignores block ids, so ids stamped on load are not an edit", () => {
    const stored = doc(para("hello", "abcd1234"));
    const loaded = doc(para("hello"));
    const stamped = doc({
      type: "paragraph",
      attrs: { id: null },
      content: [{ type: "text", text: "hello" }],
    });
    expect(bodySignature(loaded)).toBe(bodySignature(stored));
    expect(bodySignature(stamped)).toBe(bodySignature(stored));
  });

  it("matches every empty document", () => {
    expect(bodySignature(doc(para()))).toBe(bodySignature(EMPTY_BODY));
  });

  it("sees changes to text, order and attrs", () => {
    const base = doc(para("a"), para("b"));
    expect(bodySignature(doc(para("a"), para("c")))).not.toBe(
      bodySignature(base),
    );
    expect(bodySignature(doc(para("b"), para("a")))).not.toBe(
      bodySignature(base),
    );

    const callout = (variant: string): BodyDoc =>
      doc({
        type: "callout",
        attrs: { variant, id: "x" },
        content: [para("body")],
      });
    expect(bodySignature(callout("tip"))).not.toBe(
      bodySignature(callout("note")),
    );
  });
});

describe("contentEtag", () => {
  it("quotes the update time in milliseconds, as the content endpoint does", () => {
    expect(contentEtag("2026-11-29T12:00:00.000Z")).toBe(
      `"${Date.UTC(2026, 10, 29, 12)}"`,
    );
  });
});
