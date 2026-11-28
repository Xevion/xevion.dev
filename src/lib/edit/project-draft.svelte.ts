import { refreshAll } from "$app/navigation";
import { updateAdminProject } from "#lib/api.ts";
import { projectUpdate } from "#lib/edit/payload.ts";
import { editing } from "#lib/stores/editing.svelte.ts";
import type { ApiProjectDetail } from "#lib/bindings/index.ts";

/** Unsaved title and description edits for the project page being viewed. */
class ProjectDraft {
  name = $state<string | null>(null);
  shortDescription = $state<string | null>(null);
  saving = $state(false);
  /** Per-field messages from a rejected save; `form` carries anything else. */
  errors = $state.raw<Record<string, string>>({});
  /** Bumped whenever the fields must re-seed from the saved project. */
  epoch = $state(0);

  isDirty(project: ApiProjectDetail): boolean {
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

  reset() {
    this.name = null;
    this.shortDescription = null;
    this.errors = {};
    this.epoch++;
  }

  async save(project: ApiProjectDetail): Promise<boolean> {
    if (this.saving || !this.isDirty(project)) return false;
    this.saving = true;
    this.errors = {};
    editing.report({ kind: "saving", message: "Saving" });

    const result = await updateAdminProject(
      projectUpdate(project, {
        name: this.name ?? undefined,
        shortDescription: this.shortDescription ?? undefined,
      }),
    );
    if (result.isErr()) {
      const { fieldErrors, message } = result.error;
      this.errors = fieldErrors ?? { form: message };
      editing.report({ kind: "error", message: "Couldn't save" });
      this.saving = false;
      return false;
    }

    await refreshAll();
    this.reset();
    editing.report({ kind: "saved", message: "Saved" });
    this.saving = false;
    return true;
  }
}

export const projectDraft = new ProjectDraft();
