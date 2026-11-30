import { describe, expect, it } from "vitest";
import { resolveLinkInput } from "./link.ts";

describe("resolveLinkInput", () => {
  it("accepts http(s) and mailto links, trimmed", () => {
    expect(resolveLinkInput("  https://example.com/a ", "")).toEqual({
      kind: "set",
      href: "https://example.com/a",
    });
    expect(resolveLinkInput("HTTP://example.com", "")).toEqual({
      kind: "set",
      href: "HTTP://example.com",
    });
    expect(resolveLinkInput("mailto:me@example.com", "")).toEqual({
      kind: "set",
      href: "mailto:me@example.com",
    });
  });

  it("rejects what the write path would reject", () => {
    for (const bad of [
      "javascript:alert(1)",
      "example.com",
      "http:example.com",
      "ftp://example.com",
      "//example.com",
    ])
      expect(resolveLinkInput(bad, "")).toEqual({ kind: "invalid" });
  });

  it("removes on blank input and keeps an unchanged href", () => {
    expect(resolveLinkInput("   ", "https://a.dev")).toEqual({
      kind: "remove",
    });
    expect(resolveLinkInput("https://a.dev", "https://a.dev")).toEqual({
      kind: "keep",
    });
  });
});
