import { describe, expect, it } from "vitest";
import { featuredSlugs } from "./project-display.ts";

const p = (
  slug: string,
  lastActivity: string,
  over: {
    status?: "active" | "maintained" | "archived";
    featured?: boolean;
  } = {},
) => ({ slug, lastActivity, status: over.status ?? "active", ...over });

describe("featuredSlugs", () => {
  it("picks the most recently active active projects when nothing is pinned", () => {
    const list = [
      p("old", "2024-01-01T00:00:00Z"),
      p("new", "2026-01-01T00:00:00Z"),
      p("mid", "2025-01-01T00:00:00Z"),
      p("quiet", "2026-06-01T00:00:00Z", { status: "maintained" }),
    ];
    expect([...featuredSlugs(list)]).toEqual(["new", "mid"]);
  });

  it("fills remaining slots after a pin without duplicating it", () => {
    const list = [
      p("pinned", "2020-01-01T00:00:00Z", { featured: true }),
      p("a", "2026-01-01T00:00:00Z"),
      p("b", "2025-01-01T00:00:00Z"),
    ];
    expect([...featuredSlugs(list)]).toEqual(["pinned", "a"]);
  });

  it("keeps only the most recently active pins when they exceed the count", () => {
    const list = [
      p("p1", "2023-01-01T00:00:00Z", { featured: true }),
      p("p2", "2026-01-01T00:00:00Z", { featured: true }),
      p("p3", "2025-01-01T00:00:00Z", { featured: true }),
      p("auto", "2026-06-01T00:00:00Z"),
    ];
    expect([...featuredSlugs(list)]).toEqual(["p2", "p3"]);
  });

  it("counts a pinned archived project", () => {
    const list = [
      p("arch", "2019-01-01T00:00:00Z", { status: "archived", featured: true }),
      p("a", "2026-01-01T00:00:00Z"),
      p("b", "2025-01-01T00:00:00Z"),
    ];
    expect([...featuredSlugs(list)]).toEqual(["arch", "a"]);
  });
});
