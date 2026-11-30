import { isPreconditionFailed, type BodyDoc } from "#lib/edit/content/body.ts";
import type { ApiError } from "#lib/errors.ts";

/** What the mounted body editor offers the save flow. */
export interface BodySource {
  /** The body as it should be sent. */
  snapshot(): BodyDoc;
  /** Treats `doc` as the stored body from now on. */
  saved(doc: BodyDoc): void;
  /** Puts the editor back on the last stored body. */
  revert(): void;
}

/** Unsaved edits to the project body, driven by the editor and read by the save flow. */
class BodyDraft {
  dirty = $state(false);
  /** The server's message for the last rejected save. */
  error = $state<string | null>(null);
  /** True when that save lost to a newer stored body. */
  conflict = $state(false);

  private source: BodySource | null = null;
  private version: { projectId: string; etag: string } | null = null;

  attach(source: BodySource) {
    this.source = source;
    return () => {
      if (this.source !== source) return;
      this.source = null;
      this.version = null;
    };
  }

  /** Records the ETag of the stored body the editor last loaded or saved. */
  setEtag(projectId: string, etag: string | null) {
    this.version = etag ? { projectId, etag } : null;
  }

  /** The ETag a save of `projectId`'s body must match, or null when none was loaded. */
  etagFor(projectId: string): string | null {
    return this.version?.projectId === projectId ? this.version.etag : null;
  }

  setDirty(dirty: boolean) {
    this.dirty = dirty;
    if (!dirty) this.clearError();
  }

  snapshot(): BodyDoc | null {
    return this.source?.snapshot() ?? null;
  }

  saved(doc: BodyDoc) {
    this.clearError();
    this.source?.saved(doc);
  }

  fail(error: ApiError) {
    this.error = error.message;
    this.conflict = isPreconditionFailed(error);
  }

  clearError() {
    this.error = null;
    this.conflict = false;
  }

  /** The user discarded their edits. */
  revert() {
    this.source?.revert();
    this.reset();
  }

  /** Forgets the draft without touching the editor, which is going away or already current. */
  reset() {
    this.dirty = false;
    this.clearError();
  }
}

export const bodyDraft = new BodyDraft();
