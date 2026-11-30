import { apiError } from "#lib/server/api.ts";
import { getAppLogger } from "#lib/logger.ts";
import { parseOgSpec, renderOgCard } from "#lib/server/og.ts";
import type { RequestHandler } from "./$types";

const logger = getAppLogger("previews");

/** Renders a card on demand without writing to storage. */
export const GET: RequestHandler = async ({ locals, url }) => {
  const spec = parseOgSpec(url.searchParams);
  let png: Uint8Array;
  try {
    png = await renderOgCard(locals.db, spec);
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    logger.error("card render failed", {
      spec,
      cause: cause instanceof Error ? (cause.stack ?? reason) : reason,
    });
    return apiError(500, "INTERNAL", `Card render failed: ${reason}`);
  }
  return new Response(new Uint8Array(png), {
    headers: { "content-type": "image/png", "cache-control": "no-store" },
  });
};
