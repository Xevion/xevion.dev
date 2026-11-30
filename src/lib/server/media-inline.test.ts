import { describe, expect, it } from "vitest";
import type { ApiProjectMedia } from "#lib/bindings/index.ts";
import { inlineMediaIds } from "./media-inline.ts";

const image = (id: string): ApiProjectMedia => ({
  id,
  displayOrder: 0,
  mediaType: "image",
  variants: {
    thumb: { url: `https://m/${id}/thumb.webp`, width: 300, height: 200 },
    full: { url: `https://m/${id}/full.webp`, width: 1600, height: 900 },
    original: {
      url: `https://m/${id}/original.png`,
      width: 3000,
      height: 2000,
    },
  },
});

const video = (id: string): ApiProjectMedia => ({
  id,
  displayOrder: 1,
  mediaType: "video",
  variants: {
    poster: { url: `https://m/${id}/poster.webp`, width: 1280, height: 720 },
    video: { url: `https://m/${id}/original.mp4`, mime: "video/mp4" },
  },
});

const figure = (src: string) => ({ type: "figure", attrs: { src } });

describe("inlineMediaIds", () => {
  const media = [image("a"), video("b"), image("c")];

  it("finds figures nested inside other nodes, matching any variant URL", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "details", content: [figure("https://m/a/original.png")] },
        figure("https://m/b/original.mp4"),
      ],
    };
    expect(inlineMediaIds(doc, media)).toEqual(["a", "b"]);
  });

  it("ignores query strings and foreign sources", () => {
    const doc = {
      type: "doc",
      content: [figure("https://m/c/full.webp?v=2"), figure("https://x/y.png")],
    };
    expect(inlineMediaIds(doc, media)).toEqual(["c"]);
  });

  it("returns nothing without a document", () => {
    expect(inlineMediaIds(null, media)).toEqual([]);
  });
});
