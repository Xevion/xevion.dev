import type { RequestHandler } from "./$types";
import { notFound } from "#lib/server/api.ts";
import { findProjectByRef, getMediaSource } from "#lib/server/media.ts";

// R2's public domain sends no CORS headers, so the browser reads a stored file through here.
export const GET: RequestHandler = async ({ locals, params }) => {
  const project = await findProjectByRef(locals.db, params.ref);
  if (!project || (project.hidden && !locals.user)) return notFound("Project");
  const source = await getMediaSource(locals.db, project.id, params.mediaId);
  if (!source) return notFound("Media");
  return new Response(source.object.body, {
    headers: {
      "content-type": source.mime,
      "content-length": String(source.object.size),
      "cache-control": "private, no-store",
    },
  });
};
