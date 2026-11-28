import { describe, expect, it } from "vitest";
import type { ApiProjectMedia, ApiTag } from "#lib/bindings/index.ts";
import {
  coverImage,
  filterProjects,
  formatActivity,
  stackTags,
  tagCounts,
} from "./catalog.ts";

const tag = (name: string): ApiTag => ({
  id: name,
  slug: name.toLowerCase(),
  name,
});

const project = (name: string, shortDescription: string, tags: string[]) => ({
  name,
  shortDescription,
  tags: tags.map(tag),
});

describe("formatActivity", () => {
  const now = Date.UTC(2026, 10, 28, 12);

  it("omits the year within the current year", () => {
    expect(formatActivity("2026-10-27T08:00:00Z", now)).toBe("Oct 27");
  });

  it("shows month and year for earlier years", () => {
    expect(formatActivity("2024-03-05T08:00:00Z", now)).toBe("Mar 2024");
  });

  it("reads the UTC calendar day, not the local one", () => {
    expect(formatActivity("2026-01-01T00:30:00Z", now)).toBe("Jan 1");
    expect(formatActivity("2025-12-31T23:30:00Z", now)).toBe("Dec 2025");
  });
});

describe("filterProjects", () => {
  const list = [
    project("tempo", "Config-driven task runner", ["TypeScript", "CLI"]),
    project("rdap", "Browser RDAP client", ["TypeScript", "Web App"]),
    project("ferrite", "Userspace RAM tester", ["Rust", "CLI"]),
  ];

  it("matches every term against name, description and tags", () => {
    expect(filterProjects(list, "ram rust", []).map((p) => p.name)).toEqual([
      "ferrite",
    ]);
    expect(filterProjects(list, "RDAP", []).map((p) => p.name)).toEqual([
      "rdap",
    ]);
  });

  it("requires every selected tag", () => {
    expect(
      filterProjects(list, "", ["TypeScript", "CLI"]).map((p) => p.name),
    ).toEqual(["tempo"]);
  });

  it("returns everything for an empty query and no tags", () => {
    expect(filterProjects(list, "  ", [])).toHaveLength(3);
  });
});

describe("stackTags", () => {
  it("lists the most-used tags first and caps the count", () => {
    const projects = [
      project("a", "", ["Svelte", "Rust", "Zed"]),
      project("b", "", ["Rust", "Svelte"]),
      project("c", "", ["Rust", "Astro", "Bevy"]),
    ];
    const counts = tagCounts(projects);
    expect(stackTags(projects[2].tags, counts, 2)).toEqual(["Rust", "Astro"]);
    expect(stackTags(projects[0].tags, counts)).toEqual([
      "Rust",
      "Svelte",
      "Zed",
    ]);
  });
});

describe("coverImage", () => {
  const variant = (url: string) => ({ url, width: 1, height: 1 });
  const media = (
    mediaType: "image" | "video",
    variants: ApiProjectMedia["variants"],
  ): ApiProjectMedia => ({ id: "m", displayOrder: 0, mediaType, variants });

  it("prefers the requested size and falls back to what exists", () => {
    const items = [
      media("image", { medium: variant("m"), full: variant("f") }),
    ];
    expect(coverImage(items, "thumb")?.url).toBe("m");
    expect(coverImage(items, "medium")?.url).toBe("m");
  });

  it("uses a video poster and returns null with no still", () => {
    expect(
      coverImage([media("video", { poster: variant("p") })], "medium")?.url,
    ).toBe("p");
    expect(coverImage([media("video", {})], "medium")).toBeNull();
    expect(coverImage([], "medium")).toBeNull();
  });
});
