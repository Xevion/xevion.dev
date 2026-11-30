// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { DOMParser, DOMSerializer, type Node } from "@tiptap/pm/model";
import { tiptapExtensions } from "./extensions.ts";

const schema = getSchema(tiptapExtensions);

function parseHtml(html: string): Node {
  const host = document.createElement("div");
  host.innerHTML = html;
  return DOMParser.fromSchema(schema).parse(host);
}

describe("clipboard round trip", () => {
  it("re-parses a details block without copying the summary into the body", () => {
    const original = schema.nodeFromJSON({
      type: "details",
      attrs: { summary: "Why X?", open: true },
      content: [
        { type: "paragraph", content: [{ type: "text", text: "the body" }] },
      ],
    });
    const rendered = DOMSerializer.fromSchema(schema).serializeNode(original);
    const host = document.createElement("div");
    host.appendChild(rendered);

    const details = parseHtml(host.innerHTML).firstChild!;
    expect(details.type.name).toBe("details");
    expect(details.attrs).toMatchObject({ summary: "Why X?", open: true });
    expect(details.childCount).toBe(1);
    expect(details.textContent).toBe("the body");
  });
});

describe("link uri filter", () => {
  const linkHrefs = (html: string) => {
    const hrefs: string[] = [];
    parseHtml(html).descendants((node) => {
      for (const mark of node.marks)
        if (mark.type.name === "link") hrefs.push(mark.attrs.href as string);
    });
    return hrefs;
  };

  it("keeps the schemes the write path accepts and drops the rest", () => {
    expect(
      linkHrefs(
        '<p><a href="https://a.test">a</a><a href="mailto:me@a.test">b</a></p>',
      ),
    ).toEqual(["https://a.test", "mailto:me@a.test"]);
    expect(
      linkHrefs(
        '<p><a href="javascript:alert(1)">a</a><a href="/relative">b</a><a href="ftp://a.test">c</a></p>',
      ),
    ).toEqual([]);
  });
});
