import { describe, expect, it } from "vitest";
import type { ApiProjectMedia } from "#lib/bindings/index.ts";
import { figureFromMedia, figureTextPatch, isShowableSrc } from "./figure.ts";

const variant = (url: string) => ({ url, width: 10, height: 10 });

describe("figureFromMedia", () => {
  it("uses the full-size image and the stored accessibility text", () => {
    const media: ApiProjectMedia = {
      id: "m1",
      displayOrder: 0,
      mediaType: "image",
      variants: {
        thumb: variant("https://m/t.webp"),
        full: variant("https://m/f.webp"),
      },
      metadata: { altText: "A cat", caption: "  On a desk  " },
    };
    expect(figureFromMedia(media)).toEqual({
      src: "https://m/f.webp",
      alt: "A cat",
      caption: "On a desk",
      kind: "image",
    });
  });

  it("points a video at its original and leaves blank text unset", () => {
    const media: ApiProjectMedia = {
      id: "m2",
      displayOrder: 1,
      mediaType: "video",
      variants: {
        poster: variant("https://m/p.webp"),
        video: { url: "https://m/v.mp4", mime: "video/mp4" },
      },
      metadata: { altText: "   " },
    };
    expect(figureFromMedia(media)).toEqual({
      src: "https://m/v.mp4",
      alt: null,
      caption: null,
      kind: "video",
    });
  });

  it("returns null when the media has no usable URL", () => {
    expect(
      figureFromMedia({
        id: "m3",
        displayOrder: 0,
        mediaType: "video",
        variants: { poster: variant("https://m/p.webp") },
      }),
    ).toBeNull();
  });
});

describe("figure text and src", () => {
  it("stores blank alt or caption as null", () => {
    expect(figureTextPatch("alt", "  ")).toEqual({ alt: null });
    expect(figureTextPatch("caption", " Hi ")).toEqual({ caption: "Hi" });
  });

  it("shows only sources the sanitizer would keep", () => {
    expect(isShowableSrc("https://m/a.png")).toBe(true);
    expect(isShowableSrc("/media/a.png")).toBe(true);
    for (const bad of [
      "",
      null,
      undefined,
      "javascript:x",
      "data:image/png;base64,AA",
    ])
      expect(isShowableSrc(bad)).toBe(false);
  });
});
