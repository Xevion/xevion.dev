import { describe, expect, test } from "vitest";
import { buildOgCards, ogKey, type StoredOgCard } from "./og-types.ts";

const at = (iso: string): StoredOgCard => ({
  size: 1000,
  uploaded: new Date(iso),
});

describe("buildOgCards", () => {
  const projects = [
    {
      id: "b",
      name: "Beta",
      hidden: true,
      updatedAt: new Date("2026-06-02T00:00:00Z"),
    },
    {
      id: "a",
      name: "alpha",
      hidden: false,
      updatedAt: new Date("2026-06-01T00:00:00Z"),
    },
  ];

  test("lists the shared cards first, then projects by name, with stored state", () => {
    const stored = new Map([
      [ogKey({ type: "index" }), at("2026-06-03T00:00:00Z")],
      [ogKey({ type: "project", id: "a" }), at("2026-06-01T00:00:10Z")],
    ]);
    const cards = buildOgCards(projects, stored);

    expect(cards.map((c) => c.label)).toEqual([
      "Home",
      "Projects",
      "alpha",
      "Beta",
    ]);
    expect(cards[0]).toMatchObject({
      type: "index",
      storedAt: "2026-06-03T00:00:00.000Z",
      size: 1000,
    });
    expect(cards[1]!.storedAt).toBeUndefined();
    expect(cards[2]).toMatchObject({ type: "project", id: "a", hidden: false });
    expect(cards[2]!.stale).toBeUndefined();
    expect(cards[3]).toMatchObject({ id: "b", hidden: true });
    expect(cards[3]!.storedAt).toBeUndefined();
  });

  test("flags a project saved after its card was written", () => {
    const stored = new Map([
      [ogKey({ type: "project", id: "b" }), at("2026-06-01T00:00:00Z")],
    ]);
    const card = buildOgCards(projects, stored).find((c) => c.id === "b");
    expect(card!.stale).toBe(true);
  });
});
