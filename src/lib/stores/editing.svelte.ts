export type EditStatus =
  | { kind: "saving"; message: string }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

/** What a page with a pending document contributes to the header. */
export interface EditBar {
  readonly dirty: boolean;
  readonly saving: boolean;
  save(): void;
  discard(): void;
}

class EditingStore {
  private static STORAGE_KEY = "xevion.editing";
  private static SAVED_MS = 2500;
  private static ERROR_MS = 8000;

  on = $state(false);
  status = $state.raw<EditStatus | null>(null);
  bar = $state.raw<EditBar | null>(null);

  private initialized = false;
  private clearTimer: ReturnType<typeof setTimeout> | undefined;

  init() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    try {
      this.on = localStorage.getItem(EditingStore.STORAGE_KEY) === "1";
    } catch {
      this.on = false;
    }
  }

  set(on: boolean) {
    this.on = on;
    try {
      if (on) localStorage.setItem(EditingStore.STORAGE_KEY, "1");
      else localStorage.removeItem(EditingStore.STORAGE_KEY);
    } catch {
      // storage unavailable; the switch still works for this page view
    }
  }

  /** Forgets the preference when the owner signs out. */
  clear() {
    this.set(false);
    this.initialized = false;
    this.report(null);
  }

  report(status: EditStatus | null) {
    clearTimeout(this.clearTimer);
    this.status = status;
    const lifetime =
      status?.kind === "saved"
        ? EditingStore.SAVED_MS
        : status?.kind === "error"
          ? EditingStore.ERROR_MS
          : 0;
    if (lifetime > 0) {
      this.clearTimer = setTimeout(() => {
        this.status = null;
      }, lifetime);
    }
  }
}

export const editing = new EditingStore();
