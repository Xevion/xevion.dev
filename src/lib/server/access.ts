// Every route's access rule lives here; hooks.server.ts is the only caller.

export type Access =
  | { kind: "allow" }
  | { kind: "unauthorized" }
  | { kind: "not-found" }
  | { kind: "redirect"; to: string };

export interface AccessInput {
  pathname: string;
  method: string;
  authenticated: boolean;
  /** Only consulted for /setup, so the common path never pays for the lookup. */
  userExists: () => Promise<boolean>;
}

const ALLOW: Access = { kind: "allow" };

/** API reads that expose admin-only data. */
const PRIVATE_API_READ_PREFIXES = [
  "/api/sessions",
  "/api/github",
  "/api/session",
  "/api/previews",
];

/** API writes an anonymous client may make. */
const PUBLIC_API_WRITES = new Set([
  "POST /api/login",
  "POST /api/logout",
  "POST /api/auth/device",
]);

/** The form SvelteKit routes on; throws URIError on malformed escapes. */
export function decodePathname(pathname: string): string {
  return pathname.split("%25").map(decodeURI).join("%25");
}

export function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

function under(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export async function resolveAccess(input: AccessInput): Promise<Access> {
  const { pathname, method, authenticated } = input;

  // Reached only through the cron wrapper, which authenticates with a shared secret in hooks.
  if (under(pathname, "/internal")) return { kind: "not-found" };

  if (pathname === "/setup") {
    return (await input.userExists())
      ? { kind: "redirect", to: "/login" }
      : ALLOW;
  }

  if (under(pathname, "/authorize")) {
    return authenticated ? ALLOW : { kind: "redirect", to: "/login" };
  }

  if (isApiPath(pathname)) {
    if (authenticated) return ALLOW;
    const read = method === "GET" || method === "HEAD" || method === "OPTIONS";
    if (read) {
      return PRIVATE_API_READ_PREFIXES.some((p) => under(pathname, p))
        ? { kind: "unauthorized" }
        : ALLOW;
    }
    return PUBLIC_API_WRITES.has(`${method} ${pathname}`)
      ? ALLOW
      : { kind: "unauthorized" };
  }

  return ALLOW;
}
