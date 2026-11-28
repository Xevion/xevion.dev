import type {
  ApiMediaVariants,
  ApiProjectMedia,
  ApiTag,
} from "#lib/bindings/index.ts";

interface Searchable {
  name: string;
  shortDescription: string;
  tags: ApiTag[];
}

/** Every whitespace-separated term must appear in the name, blurb or a tag name. */
export function matchesQuery(project: Searchable, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = [
    project.name,
    project.shortDescription,
    ...project.tags.map((t) => t.name),
  ]
    .join("\n")
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

/** Search narrowed by tag facets: a project must carry every selected tag. */
export function filterProjects<T extends Searchable>(
  projects: T[],
  query: string,
  selected: string[],
): T[] {
  return projects.filter((p) => {
    const names = new Set(p.tags.map((t) => t.name));
    return selected.every((s) => names.has(s)) && matchesQuery(p, query);
  });
}

/** Number of projects carrying each tag name. */
export function tagCounts(projects: { tags: ApiTag[] }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of projects) {
    for (const t of p.tags) counts.set(t.name, (counts.get(t.name) ?? 0) + 1);
  }
  return counts;
}

/** The most-used tag names, ties broken alphabetically. */
export function topTagNames(counts: Map<string, number>, limit: number) {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name);
}

/** A project's tag names, most-used site-wide first. */
export function stackTags(
  tags: ApiTag[],
  counts: Map<string, number>,
  limit = 3,
): string[] {
  return tags
    .map((t) => t.name)
    .sort(
      (a, b) =>
        (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b),
    )
    .slice(0, limit);
}

/**
 * "Oct 27" within the current year, "Mar 2024" before it. Formatted in UTC so
 * the server render and the browser agree regardless of local time zone.
 */
export function formatActivity(dateString: string, now: number): string {
  const date = new Date(dateString);
  const sameYear = date.getUTCFullYear() === new Date(now).getUTCFullYear();
  return date.toLocaleDateString(
    "en-US",
    sameYear
      ? { month: "short", day: "numeric", timeZone: "UTC" }
      : { month: "short", year: "numeric", timeZone: "UTC" },
  );
}

export interface CoverImage {
  url: string;
  width: number;
  height: number;
}

const PREFERENCE: Record<"thumb" | "medium", (keyof ApiMediaVariants)[]> = {
  thumb: ["thumb", "medium", "full", "original"],
  medium: ["medium", "full", "original", "thumb"],
};

/** First still in display order: an image variant, or a video's poster. */
export function coverImage(
  media: ApiProjectMedia[],
  size: "thumb" | "medium",
): CoverImage | null {
  for (const item of media) {
    const candidates =
      item.mediaType === "video" ? (["poster"] as const) : PREFERENCE[size];
    for (const key of candidates) {
      const variant = item.variants[key];
      if (variant && "url" in variant && "width" in variant) return variant;
    }
  }
  return null;
}
