import { parseOgSpec, renderOgCard } from "#lib/server/og.ts";
import type { RequestHandler } from "./$types";

/** Renders a card on demand without writing to storage. */
export const GET: RequestHandler = async ({ locals, url }) => {
  const png = await renderOgCard(locals.db, parseOgSpec(url.searchParams));
  return new Response(new Uint8Array(png), {
    headers: { "content-type": "image/png", "cache-control": "no-store" },
  });
};
