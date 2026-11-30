import { describe, it, expect } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { renderDetailContent } from "./render.server.ts";

/** Wrap inline nodes in a single-paragraph document. */
function paragraph(...inline: JSONContent[]): JSONContent {
  return { type: "doc", content: [{ type: "paragraph", content: inline }] };
}

describe("renderDetailContent inline code", () => {
  it("highlights lang-mode inline code as an inline code block", async () => {
    const { html } = await renderDetailContent(
      paragraph(
        { type: "text", text: "run " },
        {
          type: "text",
          text: "let x = 1",
          marks: [{ type: "code", attrs: { lang: "typescript" } }],
        },
      ),
    );
    // Wrapped, dual-theme token spans, but no block <pre> — an inline code block.
    expect(html).toContain('<code class="rd-inline-code">');
    expect(html).toContain("--shiki-dark");
    expect(html).not.toContain("<pre");
  });

  it("colors token-mode inline code with a semantic class", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "Arc",
        marks: [{ type: "code", attrs: { token: "type" } }],
      }),
    );
    // Author-declared token: a class, not a grammar pass (no --shiki-dark).
    expect(html).toContain('<span class="tk-type">Arc</span>');
    expect(html).not.toContain("--shiki-dark");
  });

  it("leaves plain inline code untouched", async () => {
    const { html } = await renderDetailContent(
      paragraph({ type: "text", text: "plain", marks: [{ type: "code" }] }),
    );
    expect(html).toContain("<code>plain</code>");
    expect(html).not.toContain("rd-inline-code");
  });

  it("preserves a link wrapping inline code instead of dropping it", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "linked",
        marks: [
          { type: "link", attrs: { href: "https://example.com" } },
          { type: "code", attrs: { lang: "typescript" } },
        ],
      }),
    );
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain("linked");
  });

  it("degrades an unknown lang to plain-text highlighting without throwing", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "fizzbuzz",
        marks: [{ type: "code", attrs: { lang: "klingon" } }],
      }),
    );
    // Unknown grammar → "text"; still an inline code block, just unhighlighted.
    expect(html).toContain('<code class="rd-inline-code">');
    expect(html).toContain("fizzbuzz");
  });

  it("renders an unknown token kind as plain inline code, not a token span", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "Arc",
        marks: [{ type: "code", attrs: { token: "bogus" } }],
      }),
    );
    expect(html).toContain("<code>Arc</code>");
    expect(html).not.toContain("tk-bogus");
    expect(html).not.toContain("rd-inline-code");
  });

  it("prefers token over lang when a span carries both attrs", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "Arc",
        marks: [{ type: "code", attrs: { lang: "rust", token: "type" } }],
      }),
    );
    // token is checked first: a semantic class, not a grammar pass.
    expect(html).toContain('<span class="tk-type">Arc</span>');
    expect(html).not.toContain("--shiki-dark");
  });

  it("highlights code containing '<' instead of mistaking it for a nested mark", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "a < b",
        marks: [{ type: "code", attrs: { lang: "rust" } }],
      }),
    );
    // Took the highlight branch (rd-inline-code), not the nested-mark fallback,
    // and the '<' is escaped.
    expect(html).toContain('<code class="rd-inline-code">');
    expect(html).toContain("&lt;");
  });

  it("falls back to plain inline code for an absurdly long lang span", async () => {
    const huge = "x".repeat(5000);
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: huge,
        marks: [{ type: "code", attrs: { lang: "rust" } }],
      }),
    );
    // Over the highlight cap: escaped <code>, no Shiki pass (the renderer's own
    // guard, independent of the model's write-path length bound).
    expect(html).not.toContain("rd-inline-code");
    expect(html).not.toContain("--shiki-dark");
    expect(html).toContain(huge);
  });

  it("ignores a non-string lang attr instead of treating it as a grammar", async () => {
    const { html } = await renderDetailContent(
      paragraph({
        type: "text",
        text: "plain",
        marks: [{ type: "code", attrs: { lang: 123 } }],
      }),
    );
    expect(html).toContain("<code>plain</code>");
    expect(html).not.toContain("rd-inline-code");
  });
});

const text = (value: string, marks?: JSONContent["marks"]): JSONContent =>
  marks ? { type: "text", text: value, marks } : { type: "text", text: value };
const para = (...inline: JSONContent[]): JSONContent => ({
  type: "paragraph",
  content: inline,
});
const doc = (...content: JSONContent[]): JSONContent => ({
  type: "doc",
  content,
});
const heading = (level: number, value: string): JSONContent => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});

describe("renderDetailContent figure", () => {
  it("renders an image with alt and caption", async () => {
    const { html } = await renderDetailContent(
      doc({
        type: "figure",
        attrs: { src: "/a.png", alt: "An <alt>", caption: "Cap & more" },
      }),
    );
    expect(html).toBe(
      '<figure class="rd-figure"><img class="rd-figure-media" src="/a.png" alt="An &lt;alt&gt;" loading="lazy" /><figcaption class="rd-figure-cap">Cap &amp; more</figcaption></figure>',
    );
  });

  it("renders a video as a muted autoplaying loop with no caption element", async () => {
    const { html } = await renderDetailContent(
      doc({
        type: "figure",
        attrs: { src: "https://m.test/a.mp4", kind: "video" },
      }),
    );
    expect(html).toBe(
      '<figure class="rd-figure"><video class="rd-figure-media" src="https://m.test/a.mp4" autoplay loop muted playsinline></video></figure>',
    );
  });

  it("renders nothing for an empty src", async () => {
    const { html } = await renderDetailContent(
      doc({ type: "figure", attrs: { src: "" } }, para(text("after"))),
    );
    expect(html).toBe("<p>after</p>");
  });
});

describe("renderDetailContent containers", () => {
  it.each(["note", "tip", "warning"])(
    "renders a %s callout",
    async (variant) => {
      const { html } = await renderDetailContent(
        doc({
          type: "callout",
          attrs: { variant },
          content: [para(text("body"))],
        }),
      );
      expect(html).toBe(
        `<aside class="rd-callout" data-variant="${variant}"><p>body</p></aside>`,
      );
    },
  );

  it("renders details open and closed with an escaped summary", async () => {
    const make = (open: boolean) =>
      renderDetailContent(
        doc({
          type: "details",
          attrs: { summary: "S & <b>", open },
          content: [para(text("body"))],
        }),
      );
    const [open, closed] = await Promise.all([make(true), make(false)]);
    const body =
      '<summary>S &amp; &lt;b&gt;</summary><div class="rd-details-body"><p>body</p></div></details>';
    expect(open.html).toBe(`<details class="rd-details" open>${body}`);
    expect(closed.html).toBe(`<details class="rd-details">${body}`);
  });

  it("renders a sidenote as an aside", async () => {
    const { html } = await renderDetailContent(
      doc({ type: "sidenote", content: [para(text("tangent"))] }),
    );
    expect(html).toBe('<aside class="rd-sidenote"><p>tangent</p></aside>');
  });
});

describe("renderDetailContent headings", () => {
  it("slugs ids, dedupes repeats and collects the TOC in order", async () => {
    const { html, toc } = await renderDetailContent(
      doc(heading(2, "Setup"), heading(3, "Setup"), heading(2, "Next steps")),
    );
    expect(toc).toEqual([
      { level: 2, text: "Setup", id: "setup" },
      { level: 3, text: "Setup", id: "setup-1" },
      { level: 2, text: "Next steps", id: "next-steps" },
    ]);
    expect(html).toContain(
      '<h3 id="setup-1" class="rd-heading"><a class="rd-anchor" href="#setup-1">Setup</a></h3>',
    );
  });

  it("never emits an h1 or a bare anchor for an out-of-range level", async () => {
    const { html, toc } = await renderDetailContent(
      doc(heading(1, "Top"), { type: "heading", content: [text("No level")] }),
    );
    expect(html).not.toContain("<h1");
    expect(html).toContain('<h2 id="top"');
    expect(html).toContain('<h2 id="no-level"');
    expect(toc.map((item) => item.level)).toEqual([2, 2]);
  });

  it("drops an empty heading from the output and the TOC", async () => {
    const { html, toc } = await renderDetailContent(
      doc(
        { type: "heading", attrs: { level: 2 } },
        heading(2, "   "),
        para(text("after")),
      ),
    );
    expect(html).toBe("<p>after</p>");
    expect(toc).toEqual([]);
  });

  it("keeps a punctuation-only heading without an anchor or TOC entry", async () => {
    const { html, toc } = await renderDetailContent(doc(heading(2, "???")));
    expect(html).toBe('<h2 class="rd-heading">???</h2>');
    expect(toc).toEqual([]);
  });
});

describe("renderDetailContent lists", () => {
  it("keeps the start of an ordered list", async () => {
    const { html } = await renderDetailContent(
      doc({
        type: "orderedList",
        attrs: { start: 3 },
        content: [{ type: "listItem", content: [para(text("c"))] }],
      }),
    );
    expect(html).toBe('<ol start="3"><li><p>c</p></li></ol>');
  });
});

describe("renderDetailContent keycaps", () => {
  const render = async (...inline: JSONContent[]) =>
    (await renderDetailContent(doc(para(...inline)))).html;

  it("turns [[Key]] in prose into kbd elements", async () => {
    expect(await render(text("Press [[Shift]]+[[D]]."))).toBe(
      "<p>Press <kbd>Shift</kbd>+<kbd>D</kbd>.</p>",
    );
  });

  it("escapes the key exactly once", async () => {
    expect(await render(text("[[A&B]] [[<i>]]"))).toBe(
      "<p><kbd>A&amp;B</kbd> <kbd>&lt;i&gt;</kbd></p>",
    );
  });

  it("leaves inline code and code blocks alone", async () => {
    expect(await render(text("a[[0]]", [{ type: "code" }]))).toBe(
      "<p><code>a[[0]]</code></p>",
    );
    const { html } = await renderDetailContent(
      doc({
        type: "codeBlock",
        attrs: { language: "text" },
        content: [text("x[[1]]")],
      }),
    );
    expect(html).toContain("[[1]]");
    expect(html).not.toContain("<kbd>");
  });

  it("leaves attribute values alone", async () => {
    const html = await render(
      text("[[X]]", [
        { type: "link", attrs: { href: "https://a.test/[[Y]]" } },
      ]),
      text(" note", [{ type: "gloss", attrs: { note: "press [[Ctrl]]" } }]),
    );
    expect(html).toContain('href="https://a.test/[[Y]]"');
    expect(html).toContain('data-note="press [[Ctrl]]"');
    expect(html).toContain("<kbd>X</kbd>");
    expect(html.match(/<kbd>/g)).toHaveLength(1);
  });

  it("leaves figure attributes alone but converts the caption", async () => {
    const { html } = await renderDetailContent(
      doc({
        type: "figure",
        attrs: { src: "/a[[b]].png", alt: "[[k]]", caption: "see [[c]]" },
      }),
    );
    expect(html).toContain('src="/a[[b]].png"');
    expect(html).toContain('alt="[[k]]"');
    expect(html).toContain("see <kbd>c</kbd>");
  });
});

describe("renderDetailContent sanitizer", () => {
  it("strips a javascript: href and keeps the link's own attributes", async () => {
    const { html } = await renderDetailContent(
      doc(
        para(
          text("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]),
        ),
      ),
    );
    expect(html).not.toContain("javascript");
    expect(html).not.toContain("href");
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });

  it("keeps a safe link with its target and rel", async () => {
    const { html } = await renderDetailContent(
      doc(
        para(text("x", [{ type: "link", attrs: { href: "https://a.test" } }])),
      ),
    );
    expect(html).toBe(
      '<p><a target="_blank" rel="noopener noreferrer nofollow" href="https://a.test">x</a></p>',
    );
  });
});
