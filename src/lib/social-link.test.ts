import { describe, expect, it } from "vitest";
import { hasAllowedScheme, isSafeHref } from "./social-link.ts";

describe("hasAllowedScheme", () => {
  it.each([
    "https://github.com/xevion",
    "HTTP://example.dev",
    "mailto:me@example.dev",
    "me@example.dev",
    "xevion",
    "/about",
  ])("accepts %s", (value) => expect(hasAllowedScheme(value)).toBe(true));

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "java\tscript:alert(1)",
    "\u0001javascript:alert(1)",
    "data:text/html,x",
    "vbscript:x",
  ])("rejects %j", (value) => expect(hasAllowedScheme(value)).toBe(false));
});

describe("isSafeHref", () => {
  it("allows web, mailto and site-relative targets", () => {
    for (const href of ["https://a.dev", "mailto:a@b.dev", "/about"])
      expect(isSafeHref(href)).toBe(true);
  });

  it("refuses other schemes, protocol-relative and bare values", () => {
    for (const href of ["javascript:x", "//evil.dev", "github.com/x", "x"])
      expect(isSafeHref(href)).toBe(false);
  });
});
