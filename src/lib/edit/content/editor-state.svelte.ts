import type { Editor } from "@tiptap/core";

/** The inline mark fields a panel edits. */
export type MarkPanel = "link" | "gloss";

/**
 * Reactive reads of a TipTap editor: every transaction and focus change
 * invalidates them, so `$derived` values built on these stay current.
 */
export class EditorState {
  focused = $state(false);
  private version = $state(0);
  private ticks = 0;

  constructor(readonly editor: Editor) {
    editor.on("transaction", this.bump);
    editor.on("focus", this.onFocus);
    editor.on("blur", this.onBlur);
    this.focused = editor.isFocused;
  }

  // Counts outside the signal so an event fired from inside an effect never subscribes it.
  private bump = () => {
    this.version = ++this.ticks;
  };
  private onFocus = () => {
    this.focused = true;
    this.bump();
  };
  private onBlur = () => {
    this.focused = false;
    this.bump();
  };

  /** Changes on every transaction and focus change. */
  get revision(): number {
    return this.version;
  }

  isActive(name: string, attrs?: Record<string, unknown>): boolean {
    void this.version;
    return this.editor.isActive(name, attrs);
  }

  attrs(name: string): Record<string, unknown> {
    void this.version;
    return this.editor.getAttributes(name);
  }

  get selection() {
    void this.version;
    return this.editor.state.selection;
  }

  destroy() {
    this.editor.off("transaction", this.bump);
    this.editor.off("focus", this.onFocus);
    this.editor.off("blur", this.onBlur);
  }
}
