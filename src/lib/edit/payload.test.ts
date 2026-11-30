import { describe, expect, test } from "vitest";
import type { ApiProjectDetail, ApiSiteSettings } from "#lib/bindings/index.ts";
import { initialsOf } from "./initials.ts";
import {
  mergeSettings,
  normalizeText,
  projectUpdate,
  settingsUpdate,
  settledFields,
} from "./payload.ts";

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

describe("projectUpdate settings edits", () => {
  test("changes only the edited fields and clears with an empty string", () => {
    const body = projectUpdate(project, {
      hidden: false,
      demoUrl: "",
      tagIds: ["t2"],
      slug: "fresh-slug",
    });
    expect(body).toMatchObject({
      name: "Old name",
      hidden: false,
      private: true,
      featured: true,
      slug: "fresh-slug",
      demoUrl: "",
      githubRepo: "xevion/thing",
      tagIds: ["t2"],
      relatedIds: ["r1", "r2"],
    });
  });
});

describe("mergeSettings", () => {
  const link = (id: string, label: string, displayOrder: number) => ({
    id,
    platform: id,
    label,
    value: id,
    icon: "",
    visible: true,
    displayOrder,
  });
  const fresh = {
    identity: {
      displayName: "Fresh name",
      occupation: "B",
      bio: "C",
      siteTitle: "D",
      resumeUrl: null,
      resumeUploadedAt: null,
    },
    socialLinks: [link("a", "A", 0), link("b", "B", 1), link("c", "C", 2)],
  } satisfies ApiSiteSettings;

  test("keeps freshly stored identity fields and applies the site title", () => {
    const next = mergeSettings(fresh, { siteTitle: "New title" });
    expect(next.identity).toEqual({
      ...fresh.identity,
      siteTitle: "New title",
    });
    expect(next.socialLinks).toEqual(fresh.socialLinks);
  });

  test("reorders links, renumbers them and ignores ids that no longer exist", () => {
    const next = mergeSettings(fresh, {
      socialLinks: [
        link("c", "C2", 9),
        link("gone", "X", 1),
        link("a", "A", 5),
      ],
    });
    expect(
      next.socialLinks.map((l) => [l.id, l.label, l.displayOrder]),
    ).toEqual([
      ["c", "C2", 0],
      ["a", "A", 1],
      ["b", "B", 2],
    ]);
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

describe("settledFields", () => {
  test("settles only the fields still equal to what was sent", () => {
    expect(
      settledFields(
        { name: "Sent", shortDescription: "typed since" },
        { name: "Sent", shortDescription: "Sent blurb" },
      ),
    ).toEqual({ name: true, shortDescription: false });
  });

  test("leaves a field that was not sent alone, even if it was typed during the write", () => {
    expect(
      settledFields(
        { name: "new", shortDescription: null },
        { name: null, shortDescription: null },
      ),
    ).toEqual({ name: false, shortDescription: false });
  });
});
