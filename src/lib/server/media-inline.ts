import type { JSONContent } from "@tiptap/core";
import type { ApiProjectMedia } from "#lib/bindings/index.ts";

function mediaUrls(media: ApiProjectMedia): string[] {
  const { video, ...images } = media.variants;
  return [...Object.values(images), video].flatMap((v) => (v ? [v.url] : []));
}

function figureSources(node: JSONContent | null | undefined): string[] {
  if (!node) return [];
  const own =
    node.type === "figure" && typeof node.attrs?.src === "string"
      ? [node.attrs.src]
      : [];
  return [...own, ...(node.content ?? []).flatMap(figureSources)];
}

const bare = (url: string) => url.replace(/[?#].*$/, "");

/** Ids of the media a document already shows in a figure, matched against every variant URL. */
export function inlineMediaIds(
  doc: JSONContent | null | undefined,
  media: ApiProjectMedia[],
): string[] {
  const sources = new Set(figureSources(doc).map(bare));
  if (sources.size === 0) return [];
  return media
    .filter((m) => mediaUrls(m).some((url) => sources.has(bare(url))))
    .map((m) => m.id);
}
