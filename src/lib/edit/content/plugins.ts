import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const ACTIVE_TYPES = new Set(["callout", "details", "codeBlock", "sidenote"]);

/**
 * Marks the block nodes around the caret that carry their own controls, so the
 * stylesheet can outline them without the document changing.
 */
export const ActiveBlock = Extension.create({
  name: "activeBlock",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations: ({ doc, selection }) => {
            const { $from } = selection;
            const decorations: Decoration[] = [];
            for (let depth = $from.depth; depth > 0; depth--) {
              if (ACTIVE_TYPES.has($from.node(depth).type.name))
                decorations.push(
                  Decoration.node($from.before(depth), $from.after(depth), {
                    "data-active": "",
                  }),
                );
            }
            return decorations.length
              ? DecorationSet.create(doc, decorations)
              : null;
          },
        },
      }),
    ];
  },
});

/**
 * Hints in the paragraph under the caret when it is empty: an invitation when
 * the whole body is empty, the slash hint elsewhere. Drawn by CSS, so it never
 * takes layout space.
 */
export const BodyPlaceholder = Extension.create<{ empty: string }>({
  name: "bodyPlaceholder",
  addOptions: () => ({ empty: "Write the page body. Type / for blocks." }),
  addProseMirrorPlugins() {
    const { empty } = this.options;
    return [
      new Plugin({
        props: {
          decorations: ({ doc, selection }) => {
            const { $from } = selection;
            const parent = $from.parent;
            if (!selection.empty || parent.type.name !== "paragraph")
              return null;
            if (parent.content.size > 0) return null;
            const wholeDocEmpty = doc.childCount === 1;
            if (!wholeDocEmpty && $from.depth !== 1) return null;
            return DecorationSet.create(doc, [
              Decoration.node($from.before(), $from.after(), {
                class: "is-empty",
                "data-placeholder": wholeDocEmpty ? empty : "Type / for blocks",
              }),
            ]);
          },
        },
      }),
    ];
  },
});

/** Editor-wide keys that open the link field and save the page. */
export const ContentShortcuts = Extension.create<{
  onLink: () => void;
  onSave: () => void;
}>({
  name: "contentShortcuts",
  addOptions: () => ({ onLink: () => {}, onSave: () => {} }),
  addKeyboardShortcuts() {
    return {
      "Mod-k": () => {
        this.options.onLink();
        return true;
      },
      "Mod-s": () => {
        this.options.onSave();
        return true;
      },
    };
  },
});
