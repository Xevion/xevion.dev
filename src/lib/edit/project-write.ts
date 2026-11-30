import { goto, refreshAll } from "$app/navigation";
import { page } from "$app/state";
import { err, type Result } from "neverthrow";
import { putProjectContent, updateAdminProject } from "#lib/api.ts";
import { bodyDraft } from "#lib/edit/content/body-draft.svelte.ts";
import { isPreconditionFailed, type BodyDoc } from "#lib/edit/content/body.ts";
import type { ApiAdminProject, ApiProjectDetail } from "#lib/bindings/index.ts";
import type { ApiError } from "#lib/errors.ts";
import { projectUpdate, type ProjectEdits } from "#lib/edit/payload.ts";
import { createSerialQueue } from "#lib/edit/serial.ts";

const queue = createSerialQueue();

/** Set while the page moves on purpose (a slug change, a delete), so unsaved-edit prompts stay quiet. */
export const navigationGuard = { suppressed: false };

/** The page moved to another project before a queued write got its turn. */
export const PROJECT_CHANGED: ApiError = {
  status: 0,
  code: "PROJECT_CHANGED",
  message: "The page moved to another project before this was saved",
};

const BODY_NOT_LOADED: ApiError = {
  status: 0,
  code: "BODY_NOT_LOADED",
  message: "The body has not loaded, so it can't be saved",
};

export function isProjectChanged(error: ApiError): boolean {
  return error.code === PROJECT_CHANGED.code;
}

/** Edits, or a function that derives them from the project as loaded when the write's turn comes. */
export type EditsFor =
  | ProjectEdits
  | ((current: ApiProjectDetail) => ProjectEdits);

/**
 * Saves `edits` to project `id` on top of the project as last loaded. Every
 * writer (the inline title and lede, the settings drawer) goes through one
 * queue and reads the project afresh when its turn comes, so a later save never
 * sends the stale values an earlier one just replaced. Edits that depend on the
 * current value (a tag list) pass a function.
 */
export function writeProject(
  id: string,
  edits: EditsFor,
): Promise<Result<ApiAdminProject, ApiError>> {
  return queue.run(async () => {
    const current = page.data.project as ApiProjectDetail | undefined;
    if (current?.id !== id) return err(PROJECT_CHANGED);

    const resolved = typeof edits === "function" ? edits(current) : edits;
    const result = await updateAdminProject(projectUpdate(current, resolved));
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
 * Replaces the body of project `id`. It shares the queue with {@link writeProject}
 * and sends the ETag the body draft holds from the last load or save, so only a
 * change to the stored body (never a metadata write) can reject it. A rejected
 * ETag also reloads the page data.
 */
export function writeContent(
  id: string,
  doc: BodyDoc,
): Promise<Result<BodyDoc, ApiError>> {
  return queue.run(async () => {
    if (page.data.project?.id !== id) return err(PROJECT_CHANGED);

    const etag = bodyDraft.etagFor(id);
    if (!etag) return err(BODY_NOT_LOADED);

    const result = await putProjectContent(id, doc, etag);
    if (result.isOk() || isPreconditionFailed(result.error)) await refreshAll();
    return result;
  });
}
