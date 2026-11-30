import { describe, expect, it } from "vitest";
import { decodePathname, resolveAccess, type Access } from "./access.ts";

type Verdict = Access["kind"];

async function decide(
  method: string,
  rawPath: string,
  authenticated: boolean,
  userExists = true,
): Promise<Verdict> {
  const result = await resolveAccess({
    pathname: decodePathname(rawPath),
    method,
    authenticated,
    userExists: async () => userExists,
  });
  return result.kind;
}

describe("resolveAccess", () => {
  const rows: [string, string, Verdict, Verdict][] = [
    // method, path, anonymous, signed in
    ["GET", "/", "allow", "allow"],
    ["GET", "/projects/some-slug", "allow", "allow"],
    ["GET", "/login", "allow", "allow"],
    ["GET", "/api/projects", "allow", "allow"],
    ["GET", "/api/settings", "allow", "allow"],
    ["GET", "/api/sessions", "unauthorized", "allow"],
    ["GET", "/api/previews", "unauthorized", "allow"],
    ["GET", "/api/previews/render", "unauthorized", "allow"],
    ["GET", "/api/github/status", "unauthorized", "allow"],
    ["POST", "/api/login", "allow", "allow"],
    ["POST", "/api/auth/device", "allow", "allow"],
    ["POST", "/api/projects", "unauthorized", "allow"],
    ["PUT", "/api/projects/abc", "unauthorized", "allow"],
    ["DELETE", "/api/projects/abc", "unauthorized", "allow"],
    ["PUT", "/api/settings", "unauthorized", "allow"],
    ["POST", "/api/projects/abc/media", "unauthorized", "allow"],
    ["GET", "/authorize/abc", "redirect", "allow"],
    ["GET", "/internal/cron", "not-found", "not-found"],
    ["POST", "/internal/cron", "not-found", "not-found"],
  ];

  it.each(rows)("%s %s", async (method, path, anon, authed) => {
    expect(await decide(method, path, false)).toBe(anon);
    expect(await decide(method, path, true)).toBe(authed);
  });

  it("decides percent-encoded spellings like the canonical path", async () => {
    for (const [method, path, anon, authed] of rows) {
      const encoded = path.replace(/[a-z]/, (c) => {
        const hex = c.charCodeAt(0).toString(16).toUpperCase();
        return `%${hex}`;
      });
      expect(await decide(method, encoded, false), encoded).toBe(anon);
      expect(await decide(method, encoded, true), encoded).toBe(authed);
    }
  });

  it("keeps /setup behind the user-exists check", async () => {
    expect(await decide("GET", "/setup", false, false)).toBe("allow");
    expect(await decide("GET", "/setup", false, true)).toBe("redirect");
  });
});

describe("decodePathname", () => {
  it("decodes unreserved escapes but leaves an encoded percent alone", () => {
    expect(decodePathname("/%61pi/%73tats")).toBe("/api/stats");
    expect(decodePathname("/a%2561")).toBe("/a%2561");
  });

  it("throws on a malformed escape", () => {
    expect(() => decodePathname("/%E0%A4%A")).toThrow(URIError);
  });
});
