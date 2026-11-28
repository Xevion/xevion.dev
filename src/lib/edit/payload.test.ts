import { describe, expect, test } from "vitest";
import type { ApiProjectDetail, ApiSiteSettings } from "#lib/bindings/index.ts";
import { initialsOf } from "./initials.ts";
import { normalizeText, projectUpdate, settingsUpdate } from "./payload.ts";

const tag = (id: string) => ({
  id,
  slug: id,
  name: id,
});

const project = {
  id: "p1",
  slug: "kept-slug",
  name: "Old name",
  shortDescription: "Old blurb",
  links: [],
  status: "maintained",
  hidden: true,
  private: true,
  featured: true,
  githubRepo: "xevion/thing",
  demoUrl: "https://demo.example",
  projectType: "CLI",
  accentColor: "6366f1",
  terminalCast: { prompt: "$", lines: [{ t: "cmd", text: "run" }] },
  tags: [tag("t1"), tag("t2")],
  media: [],
  related: [
    { id: "r1", slug: "r1", name: "R1", shortDescription: "r" },
    { id: "r2", slug: "r2", name: "R2", shortDescription: "r" },
  ],
  createdAt: "2026-01-01T00:00:00.000Z",
  lastActivity: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
} as unknown as ApiProjectDetail;

describe("projectUpdate", () => {
  test("carries every stored field and sends no document", () => {
    const body = projectUpdate(project, { name: "New name" });

    expect(body).toMatchObject({
      id: "p1",
      name: "New name",
      slug: "kept-slug",
      shortDescription: "Old blurb",
      status: "maintained",
      hidden: true,
      private: true,
      featured: true,
      githubRepo: "xevion/thing",
      demoUrl: "https://demo.example",
      projectType: "CLI",
      accentColor: "6366f1",
      tagIds: ["t1", "t2"],
      relatedIds: ["r1", "r2"],
    });
    expect(body.terminalCast).toEqual(project.terminalCast);
    expect("detailContent" in body).toBe(false);
  });

  test("applies the description edit alone", () => {
    const body = projectUpdate(project, { shortDescription: "Fresh" });
    expect(body.name).toBe("Old name");
    expect(body.shortDescription).toBe("Fresh");
  });
});

describe("settingsUpdate", () => {
  test("replaces one identity field and keeps links and the rest of the identity", () => {
    const settings = {
      identity: {
        displayName: "A",
        occupation: "B",
        bio: "C",
        siteTitle: "D",
        resumeUrl: null,
        resumeUploadedAt: null,
      },
      socialLinks: [
        {
          id: "l1",
          platform: "github",
          label: "GitHub",
          value: "https://github.com/x",
          icon: "",
          visible: true,
          displayOrder: 0,
        },
      ],
    } satisfies ApiSiteSettings;

    const next = settingsUpdate(settings, "bio", "New bio");
    expect(next.identity).toEqual({ ...settings.identity, bio: "New bio" });
    expect(next.socialLinks).toEqual(settings.socialLinks);
    expect(settings.identity.bio).toBe("C");
  });
});

describe("normalizeText", () => {
  test("single-line fields collapse whitespace and newlines", () => {
    expect(normalizeText("  Ryan \n  Walters ", false)).toBe("Ryan Walters");
  });

  test("multi-line fields keep line breaks and drop trailing ones", () => {
    expect(normalizeText("one  \r\ntwo\n\n", true)).toBe("one\ntwo");
  });
});

describe("initialsOf", () => {
  test.each([
    ["Ryan Walters", "RW"],
    ["xevion", "XE"],
    ["Mary Jane Watson", "MW"],
    ["   ", "?"],
  ])("%s -> %s", (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});
