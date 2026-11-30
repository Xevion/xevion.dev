import { describe, expect, it } from "vitest";
import { Editor, getSchema, type JSONContent } from "@tiptap/core";
import { prepareDoc } from "#lib/tiptap/validate.ts";
import { renderDetailContent } from "#lib/tiptap/render.server.ts";
import { tiptapExtensions } from "#lib/tiptap/extensions.ts";
import { contentSchema } from "./extensions.ts";
import {
  insertFigure,
  replaceFigure,
  deleteBlock,
  moveBlock,
  openMenuBelow,
  turnInto,
  blockKindAt,
} from "./blocks.ts";
import { filterInsertItems, INSERT_ITEMS } from "./insert-items.ts";

const text = (t: string, marks?: JSONContent["marks"]): JSONContent =>
  marks ? { type: "text", text: t, marks } : { type: "text", text: t };
const para = (id: string, ...content: JSONContent[]): JSONContent => ({
  type: "paragraph",
  attrs: { id },
  content,
});

const EVERYTHING: JSONContent = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      attrs: { id: "p0000001" },
      content: [
        text("plain "),
        text("bold", [{ type: "bold" }]),
        text(" "),
        text("italic", [{ type: "italic" }]),
        text(" "),
        text("strike", [{ type: "strike" }]),
        text(" "),
        text("underline", [{ type: "underline" }]),
        text(" "),
        text("code", [{ type: "code" }]),
        text(" "),
        text("let x = 1", [{ type: "code", attrs: { lang: "rust" } }]),
        text(" "),
        text("Arc", [{ type: "code", attrs: { token: "type" } }]),
        text(" "),
        text("linked", [
          { type: "link", attrs: { href: "https://example.com/a" } },
        ]),
        text(" "),
        text("linked code", [
          { type: "link", attrs: { href: "mailto:me@example.com" } },
          { type: "code", attrs: { lang: "typescript" } },
        ]),
        text(" "),
        text("glossed", [{ type: "gloss", attrs: { note: "what it means" } }]),
        { type: "hardBreak" },
        text("after the break"),
      ],
    },
    {
      type: "heading",
      attrs: { id: "h0000002", level: 2 },
      content: [text("Section")],
    },
    {
      type: "heading",
      attrs: { id: "h0000003", level: 3 },
      content: [text("Subsection")],
    },
    {
      type: "heading",
      attrs: { id: "h0000004", level: 4 },
      content: [text("Minor")],
    },
    {
      type: "bulletList",
      attrs: { id: "l0000005" },
      content: [
        {
          type: "listItem",
          attrs: { id: "i0000006" },
          content: [
            para("p0000007", text("first")),
            {
              type: "orderedList",
              attrs: { id: "l0000008" },
              content: [
                {
                  type: "listItem",
                  attrs: { id: "i0000009" },
                  content: [para("p000000a", text("nested"))],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "blockquote",
      attrs: { id: "q000000b" },
      content: [para("p000000c", text("quoted"))],
    },
    {
      type: "codeBlock",
      attrs: { id: "c000000d", language: "rust" },
      content: [text('fn main() {\n    println!("hi");\n}')],
    },
    { type: "horizontalRule", attrs: { id: "r000000e" } },
    {
      type: "figure",
      attrs: {
        id: "f000000f",
        src: "https://media.example/a.webp",
        alt: "An image",
        caption: "With a caption",
        kind: "image",
      },
    },
    {
      type: "figure",
      attrs: {
        id: "f0000010",
        src: "https://media.example/v.mp4",
        alt: null,
        caption: null,
        kind: "video",
      },
    },
    ...(["note", "tip", "warning"] as const).map(
      (variant, i): JSONContent => ({
        type: "callout",
        attrs: { id: `a000001${i}`, variant },
        content: [para(`p00000${i}2`, text(`${variant} body`))],
      }),
    ),
    {
      type: "details",
      attrs: { id: "d0000013", summary: "Why?", open: true },
      content: [para("p0000014", text("because"))],
    },
    {
      type: "details",
      attrs: { id: "d0000015", summary: "Closed one", open: false },
      content: [para("p0000016", text("hidden"))],
    },
    {
      type: "sidenote",
      attrs: { id: "s0000017" },
      content: [para("p0000018", text("aside"))],
    },
  ],
};

const blocksOf = (editor: Editor) =>
  editor.getJSON().content!.map((node) => node.type);

function collectIds(node: JSONContent, into: string[] = []): string[] {
  const id = node.attrs?.id;
  if (typeof id === "string") into.push(id);
  for (const child of node.content ?? []) collectIds(child, into);
  return into;
}

describe("editor schema", () => {
  it("defines the same nodes, marks and attrs as the published schema", () => {
    const shape = (extensions: typeof contentSchema) => {
      const schema = getSchema(extensions);
      const attrs = (spec: { attrs?: Record<string, unknown> }) =>
        Object.keys(spec.attrs ?? {}).sort();
      return {
        nodes: Object.fromEntries(
          Object.entries(schema.nodes).map(([name, type]) => [
            name,
            [
              type.spec.content ?? "",
              type.spec.group ?? "",
              ...attrs(type.spec),
            ],
          ]),
        ),
        marks: Object.fromEntries(
          Object.entries(schema.marks).map(([name, type]) => [
            name,
            attrs(type.spec),
          ]),
        ),
      };
    };
    expect(shape(contentSchema)).toEqual(shape(tiptapExtensions));
  });
});

describe("round trip through the editor", () => {
  it("emits a document the write path accepts and renders identically", async () => {
    const authored = prepareDoc(EVERYTHING);
    expect(authored.ok).toBe(true);
    if (!authored.ok || !authored.doc) return;

    const editor = new Editor({
      extensions: contentSchema,
      content: authored.doc,
    });
    const emitted = prepareDoc(editor.getJSON());
    expect(emitted.ok).toBe(true);
    if (!emitted.ok || !emitted.doc) return;

    expect(collectIds(emitted.doc)).toEqual(collectIds(authored.doc));
    const [before, after] = await Promise.all([
      renderDetailContent(authored.doc),
      renderDetailContent(emitted.doc),
    ]);
    expect(after.html).toBe(before.html);
    expect(after.toc).toEqual(before.toc);
    editor.destroy();
  });

  it("keeps the attrs of untouched blocks when others are edited", () => {
    const editor = new Editor({
      extensions: contentSchema,
      content: EVERYTHING,
    });
    editor.commands.setTextSelection(3);
    editor.commands.insertContent({ type: "text", text: " more" });
    const calloutPos = editor
      .getJSON()
      .content!.findIndex((n) => n.type === "callout");
    let pos = 0;
    editor.state.doc.forEach((node, offset, index) => {
      if (index === calloutPos) pos = offset;
    });
    editor.commands.setTextSelection(pos + 2);
    editor.commands.updateAttributes("callout", { variant: "warning" });

    const result = prepareDoc(editor.getJSON());
    expect(result.ok).toBe(true);
    const doc = result.ok ? result.doc! : null;
    expect(doc!.content![calloutPos]!.attrs).toMatchObject({
      id: "a0000010",
      variant: "warning",
    });
    expect(doc!.content!.at(-3)!.attrs).toMatchObject({
      summary: "Why?",
      open: true,
    });
    editor.destroy();
  });
});

describe("block operations", () => {
  const sample = (): Editor =>
    new Editor({
      extensions: contentSchema,
      content: {
        type: "doc",
        content: [
          para("a0000001", text("one")),
          para("b0000002", text("two")),
          para("c0000003", text("three")),
        ],
      },
    });

  it("turns a block into every text kind and back, keeping its text", () => {
    const editor = sample();
    const pos = (n: number) => {
      let at = 0;
      editor.state.doc.forEach((_, offset, i) => i === n && (at = offset));
      return at;
    };
    for (const kind of [
      "heading3",
      "bulletList",
      "orderedList",
      "blockquote",
      "codeBlock",
      "heading2",
      "paragraph",
    ] as const) {
      expect(turnInto(editor, pos(1), kind)).toBe(true);
      expect(blockKindAt(editor, pos(1))).toBe(kind);
      expect(editor.state.doc.child(1).textContent).toBe("two");
      expect(editor.state.doc.childCount).toBe(3);
    }
    editor.destroy();
  });

  it("leaves containers alone", () => {
    const editor = new Editor({
      extensions: contentSchema,
      content: {
        type: "doc",
        content: [
          {
            type: "callout",
            attrs: { variant: "tip" },
            content: [para("a0000001", text("in a callout"))],
          },
        ],
      },
    });
    expect(turnInto(editor, 0, "heading2")).toBe(false);
    expect(blocksOf(editor)).toEqual(["callout"]);
    editor.destroy();
  });

  it("moves a block past its neighbour and keeps ids", () => {
    const editor = sample();
    const first = editor.state.doc.child(0).nodeSize;
    expect(moveBlock(editor, first, -1)).toBe(0);
    expect(editor.state.doc.child(0).textContent).toBe("two");
    expect(editor.getJSON().content!.map((n) => n.attrs!.id)).toEqual([
      "b0000002",
      "a0000001",
      "c0000003",
    ]);
    expect(moveBlock(editor, 0, -1)).toBeNull();
    const last =
      editor.state.doc.content.size - editor.state.doc.lastChild!.nodeSize;
    expect(moveBlock(editor, last, 1)).toBeNull();
    editor.destroy();
  });

  it("deletes a block, and leaves one empty paragraph when none remain", () => {
    const editor = sample();
    expect(deleteBlock(editor, 0)).toBe(true);
    expect(editor.state.doc.childCount).toBe(2);
    deleteBlock(editor, 0);
    deleteBlock(editor, 0);
    expect(blocksOf(editor)).toEqual(["paragraph"]);
    expect(editor.state.doc.textContent).toBe("");
    editor.destroy();
  });

  it("opens the slash menu text below a block", () => {
    const editor = sample();
    expect(openMenuBelow(editor, 0)).toBe(true);
    expect(editor.state.doc.child(1).textContent).toBe("/");
    editor.destroy();
  });
});

describe("insert items", () => {
  const run = (id: string, seed: JSONContent = para("a0000001", text("/"))) => {
    const editor = new Editor({
      extensions: contentSchema,
      content: { type: "doc", content: [seed] },
    });
    editor.commands.setTextSelection(2);
    const item = INSERT_ITEMS.find((i) => i.id === id)!;
    item.run({
      editor,
      range: { from: 1, to: 2 },
      pickMedia: () => {},
    });
    return editor;
  };

  it("wraps the emptied paragraph in callouts, details and sidenotes", () => {
    expect(run("callout").getJSON().content![0]).toMatchObject({
      type: "callout",
      attrs: { variant: "note" },
    });
    expect(run("details").getJSON().content![0]).toMatchObject({
      type: "details",
      attrs: { summary: "Details", open: false },
    });
    expect(run("sidenote").getJSON().content![0]!.type).toBe("sidenote");
  });

  it("produces documents that pass validation", () => {
    for (const item of INSERT_ITEMS.filter((i) => i.id !== "media")) {
      const editor = run(item.id);
      const result = prepareDoc(editor.getJSON());
      expect(result.ok, item.id).toBe(true);
      editor.destroy();
    }
  });

  it("filters by title or alias", () => {
    expect(filterInsertItems("warn").map((i) => i.id)).toEqual(["callout"]);
    expect(filterInsertItems("img")).toEqual([]);
    expect(filterInsertItems("image").map((i) => i.id)).toEqual(["media"]);
    expect(filterInsertItems("").length).toBe(INSERT_ITEMS.length);
  });
});

describe("figures", () => {
  const figure = {
    src: "https://media.example/new.webp",
    alt: null,
    caption: null,
    kind: "image" as const,
  };

  it("replaces the slash text with a figure and keeps a paragraph to type in below it", () => {
    const editor = new Editor({
      extensions: contentSchema,
      content: { type: "doc", content: [para("a0000001", text("/img"))] },
    });
    expect(insertFigure(editor, figure, { from: 1, to: 5 })).toBe(true);
    const blocks = editor.getJSON().content!;
    expect(blocks.map((b) => b.type)).toEqual(["figure", "paragraph"]);
    expect(blocks[0]!.attrs).toMatchObject({ src: figure.src, kind: "image" });
    expect(prepareDoc(editor.getJSON()).ok).toBe(true);
    editor.destroy();
  });

  it("adds no extra paragraph when a block already follows", () => {
    const editor = new Editor({
      extensions: contentSchema,
      content: {
        type: "doc",
        content: [para("a0000001", text("/")), para("b0000002", text("next"))],
      },
    });
    insertFigure(editor, figure, { from: 1, to: 2 });
    expect(editor.getJSON().content!.map((b) => b.type)).toEqual([
      "figure",
      "paragraph",
    ]);
    expect(editor.state.doc.child(1).textContent).toBe("next");
    editor.destroy();
  });

  it("replaces the media but keeps text the author wrote", () => {
    const editor = new Editor({
      extensions: contentSchema,
      content: {
        type: "doc",
        content: [
          {
            type: "figure",
            attrs: {
              id: "f0000001",
              src: "https://media.example/old.webp",
              alt: "mine",
              caption: null,
              kind: "image",
            },
          },
        ],
      },
    });
    const next = {
      ...figure,
      alt: "stock alt",
      caption: "stock caption",
      kind: "video" as const,
    };
    expect(replaceFigure(editor, 0, next)).toBe(true);
    expect(editor.getJSON().content![0]!.attrs).toMatchObject({
      id: "f0000001",
      src: figure.src,
      kind: "video",
      alt: "mine",
      caption: "stock caption",
    });
    editor.destroy();
  });
});
