import type { RequestHandler } from "./$types";
import { apiError, notFound, ok } from "#lib/server/api.ts";
import { parseAnalysisField } from "#lib/server/media-analysis.ts";
import { findProjectByRef, setMediaAnalysis } from "#lib/server/media.ts";

export const PUT: RequestHandler = async ({ locals, params, request }) => {
  const project = await findProjectByRef(locals.db, params.ref);
  if (!project) return notFound("Project");

  const form = await request.formData().catch(() => null);
  if (!form)
    return apiError(400, "BAD_REQUEST", "Expected multipart/form-data");
  const analysis = parseAnalysisField(form.get("metadata"));
  if (!analysis.ok) {
    return apiError(400, "VALIDATION_ERROR", "Invalid metadata", {
      metadata: analysis.message,
    });
  }
  const poster = form.get("poster");

  const media = await setMediaAnalysis(locals.db, project.id, params.mediaId, {
    poster: poster instanceof File ? poster : null,
    analysis: analysis.value,
  });
  if (!media) return notFound("Media");
  return ok(media);
};
