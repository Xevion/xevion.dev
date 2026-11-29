import type { ApiOgCard } from "#lib/bindings/index.ts";

/**
 * Discriminated union of all OG image types.
 */
export type OGImageSpec =
  | { type: "index" }
  | { type: "projects" }
  | { type: "project"; id: string };

const MEDIA_BASE_URL = "https://media.xevion.dev";

/**
 * Generate the R2 public URL for an OG image.
 *
 * @param spec - The OG image specification
 * @param version - Optional cache-bust token (e.g. a project's `updatedAt`).
 *   Appended as `?v=`, so the long-lived `immutable` R2 object refreshes the
 *   instant the underlying content changes (the key is overwritten in place).
 * @returns Full URL to the R2-hosted image
 */
export function getOGImageUrl(
  spec: OGImageSpec,
  version?: string | number,
): string {
  let url: string;
  switch (spec.type) {
    case "index":
      url = `${MEDIA_BASE_URL}/og/index.png`;
      break;
    case "projects":
      url = `${MEDIA_BASE_URL}/og/projects.png`;
      break;
    case "project":
      url = `${MEDIA_BASE_URL}/og/project/${spec.id}.png`;
      break;
  }

  return version != null ? `${url}?v=${version}` : url;
}

/** The R2 object key a card is stored under. */
export function ogKey(spec: OGImageSpec): string {
  switch (spec.type) {
    case "index":
      return "og/index.png";
    case "projects":
      return "og/projects.png";
    case "project":
      return `og/project/${spec.id}.png`;
  }
}

export interface StoredOgCard {
  size: number;
  uploaded: Date;
}

interface CardProject {
  id: string;
  name: string;
  hidden: boolean;
  updatedAt: Date;
}

/** A project's card is rewritten when the project is saved, so an older object is out of date. */
const STALE_AFTER_MS = 60_000;

/** One entry per card the site should have, with what is currently stored for it. */
export function buildOgCards(
  projects: readonly CardProject[],
  stored: ReadonlyMap<string, StoredOgCard>,
): ApiOgCard[] {
  const entry = (
    spec: OGImageSpec,
    label: string,
    extra: Partial<ApiOgCard> = {},
  ): ApiOgCard => {
    const object = stored.get(ogKey(spec));
    return {
      type: spec.type,
      ...(spec.type === "project" ? { id: spec.id } : {}),
      label,
      ...extra,
      ...(object
        ? {
            storedAt: object.uploaded.toISOString(),
            size: object.size,
          }
        : {}),
    };
  };
  return [
    entry({ type: "index" }, "Home"),
    entry({ type: "projects" }, "Projects"),
    ...[...projects]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => {
        const card = entry({ type: "project", id: p.id }, p.name, {
          hidden: p.hidden,
        });
        const object = stored.get(ogKey({ type: "project", id: p.id }));
        const stale =
          object !== undefined &&
          p.updatedAt.getTime() - object.uploaded.getTime() > STALE_AFTER_MS;
        return stale ? { ...card, stale } : card;
      }),
  ];
}
