import { getLogger } from "@logtape/logtape";
import { getProjectContent } from "#lib/api.ts";
import { bodyDraft } from "#lib/edit/content/body-draft.svelte.ts";
import { settledFields, type FieldDrafts } from "#lib/edit/payload.ts";
import {
  isProjectChanged,
  writeContent,
  writeProject,
} from "#lib/edit/project-write.ts";
import { editing } from "#lib/stores/editing.svelte.ts";
import type { ApiProjectDetail } from "#lib/bindings/index.ts";

const logger = getLogger(["edit", "project-draft"]);

/** Unsaved title, description and body edits for the project page being viewed. */
class ProjectDraft {
  name = $state<string | null>(null);
  shortDescription = $state<string | null>(null);
  saving = $state(false);
  /** Per-field messages from a rejected save; `form` carries anything else. */
  errors = $state.raw<Record<string, string>>({});
  /** Bumped whenever the title field must re-seed from the saved project. */
  nameEpoch = $state(0);
  /** Bumped whenever the description field must re-seed from the saved project. */
  shortDescriptionEpoch = $state(0);

  isDirty(project: ApiProjectDetail): boolean {
    return this.fieldsDirty(project) || bodyDraft.dirty;
  }

  private fieldsDirty(project: ApiProjectDetail): boolean {
    return (
      (this.name !== null && this.name !== project.name) ||
      (this.shortDescription !== null &&
        this.shortDescription !== project.shortDescription)
    );
  }

  setName(next: string) {
    this.name = next;
    this.errors = { ...this.errors, name: "" };
  }

  setShortDescription(next: string) {
    this.shortDescription = next;
    this.errors = { ...this.errors, shortDescription: "" };
  }

  private resetFields(only?: Record<keyof FieldDrafts, boolean>) {
    if (!only || only.name) {
      this.name = null;
      this.nameEpoch++;
    }
    if (!only || only.shortDescription) {
      this.shortDescription = null;
      this.shortDescriptionEpoch++;
    }
    this.errors = {};
  }

  reset() {
    this.resetFields();
    this.saving = false;
    bodyDraft.reset();
  }

  /** Drops every unsaved edit, putting the body editor back on the stored body. */
  discard() {
    bodyDraft.revert();
    this.reset();
  }

  async save(project: ApiProjectDetail): Promise<boolean> {
    if (this.saving || !this.isDirty(project)) return false;
    this.saving = true;
    const overwrite = bodyDraft.conflict;
    this.errors = {};
    bodyDraft.clearError();
    editing.report({ kind: "saving", message: "Saving" });

    try {
      const outcome = await this.persist(project, overwrite);
      if (outcome === "moved") editing.report(null);
      else if (outcome === "saved")
        editing.report({ kind: "saved", message: "Saved" });
      else editing.report({ kind: "error", message: "Couldn't save" });
      return outcome === "saved";
    } catch (cause) {
      logger.error("Save threw", { cause: String(cause) });
      this.errors = { form: "Couldn't save. Try again." };
      editing.report({ kind: "error", message: "Couldn't save" });
      return false;
    } finally {
      this.saving = false;
    }
  }

  private async persist(
    project: ApiProjectDetail,
    overwrite: boolean,
  ): Promise<"saved" | "failed" | "moved"> {
    if (this.fieldsDirty(project)) {
      const sent: FieldDrafts = {
        name: this.name,
        shortDescription: this.shortDescription,
      };
      const result = await writeProject(project.id, {
        name: sent.name ?? undefined,
        shortDescription: sent.shortDescription ?? undefined,
      });
      if (result.isErr()) {
        if (isProjectChanged(result.error)) return "moved";
        const { fieldErrors, message } = result.error;
        this.errors = fieldErrors ?? { form: message };
        return "failed";
      }
      this.resetFields(settledFields(this, sent));
    }

    const doc = bodyDraft.dirty ? bodyDraft.snapshot() : null;
    if (!doc) return "saved";

    // Saving over a conflict notice is the user choosing to overwrite, so take the current version.
    if (overwrite) {
      const latest = await getProjectContent(project.id);
      if (latest.isErr()) {
        bodyDraft.fail(latest.error);
        return "failed";
      }
    }
    const result = await writeContent(project.id, doc);
    if (result.isErr()) {
      if (isProjectChanged(result.error)) return "moved";
      bodyDraft.fail(result.error);
      return "failed";
    }
    bodyDraft.saved(doc);
    return "saved";
  }
}

export const projectDraft = new ProjectDraft();
