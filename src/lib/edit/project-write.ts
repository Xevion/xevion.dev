import { goto, refreshAll } from "$app/navigation";
import { page } from "$app/state";
import type { Result } from "neverthrow";
import { putProjectContent, updateAdminProject } from "#lib/api.ts";
import {
  contentEtag,
  isPreconditionFailed,
  type BodyDoc,
} from "#lib/edit/content/body.ts";
import type { ApiAdminProject, ApiProjectDetail } from "#lib/bindings/index.ts";
import type { ApiError } from "#lib/errors.ts";
import { projectUpdate, type ProjectEdits } from "#lib/edit/payload.ts";
import { createSerialQueue } from "#lib/edit/serial.ts";

const queue = createSerialQueue();

/** Set while the page moves on purpose (a slug change, a delete), so unsaved-edit prompts stay quiet. */
export const navigationGuard = { suppressed: false };

/**
 * Saves `edits` on top of the project as last loaded. Every writer (the inline
 * title and lede, the settings drawer) goes through one queue and reads the
 * project afresh when its turn comes, so a later save never sends the stale
 * values an earlier one just replaced.
 */
export function writeProject(
  edits: ProjectEdits,
): Promise<Result<ApiAdminProject, ApiError>> {
  return queue.run(async () => {
    const current = page.data.project as ApiProjectDetail;
    const result = await updateAdminProject(projectUpdate(current, edits));
    if (result.isErr()) return result;

    if (result.value.slug !== current.slug) {
      navigationGuard.suppressed = true;
      try {
        await goto(`/projects/${encodeURIComponent(result.value.slug)}`, {
          replace: true,
          reset: false,
          state: page.state,
        });
      } finally {
        navigationGuard.suppressed = false;
      }
    } else {
      await refreshAll();
    }
    return result;
  });
}

/**
 * Replaces the project body. It shares the queue with {@link writeProject}, so
 * the etag is built from the `updatedAt` the preceding write left behind. A
 * rejected etag also reloads the page data, so a deliberate retry carries the
 * current one.
 */
export function writeContent(doc: BodyDoc): Promise<Result<BodyDoc, ApiError>> {
  return queue.run(async () => {
    const current = page.data.project as ApiProjectDetail;
    const result = await putProjectContent(
      current.id,
      doc,
      contentEtag(current.updatedAt),
    );
    if (result.isOk() || isPreconditionFailed(result.error)) await refreshAll();
    return result;
  });
}
