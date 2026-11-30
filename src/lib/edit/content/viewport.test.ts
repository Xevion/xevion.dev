import { describe, expect, it } from "vitest";
import { keyboardInset } from "./viewport.ts";

describe("keyboardInset", () => {
  it("reports how much of the layout viewport a keyboard covers", () => {
    expect(keyboardInset(844, { height: 520, offsetTop: 0 })).toBe(324);
  });

  it("accounts for a visual viewport scrolled within the layout viewport", () => {
    expect(keyboardInset(844, { height: 500, offsetTop: 100 })).toBe(244);
  });

  it("ignores the small gaps browser chrome leaves", () => {
    expect(keyboardInset(844, { height: 800, offsetTop: 0 })).toBe(0);
    expect(keyboardInset(844, { height: 844, offsetTop: 0 })).toBe(0);
  });
});
