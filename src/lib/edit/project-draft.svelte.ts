import { bodyDraft } from "#lib/edit/content/body-draft.svelte.ts";
import { writeContent, writeProject } from "#lib/edit/project-write.ts";
import { editing } from "#lib/stores/editing.svelte.ts";
import type { ApiProjectDetail } from "#lib/bindings/index.ts";

/** Unsaved title, description and body edits for the project page being viewed. */
class ProjectDraft {
  name = $state<string | null>(null);
  shortDescription = $state<string | null>(null);
  saving = $state(false);
  /** Per-field messages from a rejected save; `form` carries anything else. */
  errors = $state.raw<Record<string, string>>({});
  /** Bumped whenever the fields must re-seed from the saved project. */
  epoch = $state(0);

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

  private resetFields() {
    this.name = null;
    this.shortDescription = null;
    this.errors = {};
    this.epoch++;
  }

  reset() {
    this.resetFields();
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
    this.errors = {};
    bodyDraft.clearError();
    editing.report({ kind: "saving", message: "Saving" });

    if (this.fieldsDirty(project)) {
      const result = await writeProject({
        name: this.name ?? undefined,
        shortDescription: this.shortDescription ?? undefined,
      });
      if (result.isErr()) {
        const { fieldErrors, message } = result.error;
        this.errors = fieldErrors ?? { form: message };
        return this.failed();
      }
      this.resetFields();
    }

    const doc = bodyDraft.dirty ? bodyDraft.snapshot() : null;
    if (doc) {
      const result = await writeContent(doc);
      if (result.isErr()) {
        bodyDraft.fail(result.error);
        return this.failed();
      }
      bodyDraft.saved(doc);
    }

    editing.report({ kind: "saved", message: "Saved" });
    this.saving = false;
    return true;
  }

  private failed(): false {
    editing.report({ kind: "error", message: "Couldn't save" });
    this.saving = false;
    return false;
  }
}

export const projectDraft = new ProjectDraft();
