const SAFE_SCHEMES = new Set(["http", "https", "mailto"]);

/** Browsers drop control characters and spaces when reading a URL's scheme. */
function schemeOf(value: string): string | null {
  const match = /^([a-z][a-z0-9+.-]*):/i.exec(
    // eslint-disable-next-line no-control-regex -- the URL parser ignores C0 controls too
    value.replace(/[\u0000- ]/g, ""),
  );
  return match ? match[1]!.toLowerCase() : null;
}

/** A stored value is a bare address or username, or a URL with a web or mailto scheme. */
export function hasAllowedScheme(value: string): boolean {
  const scheme = schemeOf(value);
  return scheme === null || SAFE_SCHEMES.has(scheme);
}

/** An href the page may emit: http(s), mailto, or a site-relative path. */
export function isSafeHref(href: string): boolean {
  const scheme = schemeOf(href);
  if (scheme !== null) return SAFE_SCHEMES.has(scheme);
  return href.startsWith("/") && !href.startsWith("//");
}
