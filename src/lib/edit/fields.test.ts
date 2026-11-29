import { describe, expect, test } from "vitest";
import { moveItem, normalizeHex, syncSummary } from "./fields.ts";

describe("normalizeHex", () => {
  test.each([
    ["#B7410E", "b7410e"],
    ["  6366f1 ", "6366f1"],
    ["fff", null],
    ["#12345g", null],
    ["", null],
  ])("%j -> %j", (input, expected) => {
    expect(normalizeHex(input)).toBe(expected);
  });
});

describe("moveItem", () => {
  test("moves within bounds and leaves out-of-range moves alone", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "c", "b"]);
    expect(moveItem(["a", "b"], 1, 2)).toEqual(["a", "b"]);
    expect(moveItem(["a", "b"], -1, 0)).toEqual(["a", "b"]);
  });
});

describe("syncSummary", () => {
  const now = Date.parse("2026-06-10T12:00:00Z");
  test("an error outranks a recent success", () => {
    expect(
      syncSummary(
        {
          githubRepo: "a/b",
          githubSyncedAt: "2026-06-10T11:00:00Z",
          githubSyncError: "rate limited",
        },
        now,
      ),
    ).toEqual({ tone: "error", text: "Sync failed: rate limited" });
  });

  test("reports the age of the last sync, or that none happened", () => {
    expect(
      syncSummary(
        { githubRepo: "a/b", githubSyncedAt: "2026-06-10T09:00:00Z" },
        now,
      ),
    ).toEqual({ tone: "ok", text: "Synced 3h ago" });
    expect(syncSummary({ githubRepo: "a/b" }, now).tone).toBe("idle");
  });
});
