import type { Editor, Range } from "@tiptap/core";

export interface InsertContext {
  editor: Editor;
  /** The typed "/query" to replace. */
  range: Range;
  /** Opens the media picker; the chosen figure replaces `range`. */
  pickMedia: (range: Range) => void;
}

export interface InsertItem {
  id: string;
  title: string;
  hint: string;
  aliases: string[];
  run: (ctx: InsertContext) => void;
}

const HEADING_HINT = {
  2: "Section heading",
  3: "Subsection heading",
  4: "Minor heading",
} as const;

const heading = (level: 2 | 3 | 4): InsertItem => ({
  id: `h${level}`,
  title: `Heading ${level}`,
  hint: HEADING_HINT[level],
  aliases: [`h${level}`],
  run: ({ editor, range }) =>
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .setNode("heading", { level })
      .run(),
});

export const INSERT_ITEMS: InsertItem[] = [
  {
    id: "text",
    title: "Text",
    hint: "Plain paragraph",
    aliases: ["paragraph", "p", "body"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setNode("paragraph").run(),
  },
  heading(2),
  heading(3),
  heading(4),
  {
    id: "bullet",
    title: "Bullet list",
    hint: "Unordered list",
    aliases: ["ul", "unordered", "list"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    id: "numbered",
    title: "Numbered list",
    hint: "Ordered list",
    aliases: ["ol", "ordered", "number"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    id: "quote",
    title: "Quote",
    hint: "Set a passage apart",
    aliases: ["blockquote", "citation"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
  },
  {
    id: "code",
    title: "Code block",
    hint: "Highlighted source",
    aliases: ["pre", "snippet"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    id: "divider",
    title: "Divider",
    hint: "Horizontal rule",
    aliases: ["hr", "rule", "separator", "---"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
  {
    id: "callout",
    title: "Callout",
    hint: "Note, tip or warning",
    aliases: ["note", "tip", "warning", "admonition", "aside"],
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .wrapIn("callout", { variant: "note" })
        .run(),
  },
  {
    id: "details",
    title: "Details",
    hint: "Collapsible section",
    aliases: ["collapse", "toggle", "disclosure", "summary"],
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .wrapIn("details", { summary: "Details", open: false })
        .run(),
  },
  {
    id: "sidenote",
    title: "Sidenote",
    hint: "Quiet aside",
    aliases: ["margin", "aside"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).wrapIn("sidenote").run(),
  },
  {
    id: "media",
    title: "Image or video",
    hint: "From this project's media",
    aliases: ["image", "figure", "picture", "photo", "video", "upload"],
    run: ({ pickMedia, range }) => pickMedia(range),
  },
];

/** Items whose title or an alias contains `query`, in menu order. */
export function filterInsertItems(query: string): InsertItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return INSERT_ITEMS;
  return INSERT_ITEMS.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.aliases.some((alias) => alias.includes(q)),
  );
}
