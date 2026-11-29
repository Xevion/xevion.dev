import { env } from "cloudflare:workers";
import { notFound } from "#lib/server/api.ts";
import { parseOgSpec } from "#lib/server/og.ts";
import { ogKey } from "#lib/og-types.ts";
import type { RequestHandler } from "./$types";

/** The card as stored in R2, which is what a shared link unfurls to. */
export const GET: RequestHandler = async ({ url }) => {
  const object = await env.BUCKET.get(ogKey(parseOgSpec(url.searchParams)));
  if (!object) notFound("Card");
  return new Response(object!.body, {
    headers: { "content-type": "image/png", "cache-control": "no-store" },
  });
};
