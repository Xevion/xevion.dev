import type { ApiProjectMedia } from "#lib/bindings/index.ts";

export type FigureKind = "image" | "video";

export interface FigureAttrs {
  src: string;
  alt: string | null;
  caption: string | null;
  kind: FigureKind;
}

const blankToNull = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};

/** The figure a project media item becomes, or null when it has no URL a figure could show. */
export function figureFromMedia(media: ApiProjectMedia): FigureAttrs | null {
  const { variants, metadata } = media;
  const isVideo = media.mediaType === "video";
  const src = isVideo
    ? variants.video?.url
    : (variants.full ?? variants.original ?? variants.medium)?.url;
  if (!src) return null;
  return {
    src,
    alt: blankToNull(metadata?.altText ?? metadata?.label),
    caption: blankToNull(metadata?.caption),
    kind: isVideo ? "video" : "image",
  };
}

/** The attr patch for an alt or caption edit: blank text clears the attr rather than storing "". */
export function figureTextPatch(
  field: "alt" | "caption",
  text: string,
): Partial<FigureAttrs> {
  return { [field]: blankToNull(text) };
}

/** The renderer drops a figure without a source, and the sanitizer drops any scheme but http(s). */
export function isShowableSrc(src: unknown): src is string {
  return typeof src === "string" && /^(https?:\/\/|\/)/i.test(src);
}
