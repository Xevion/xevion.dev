import type { Editor, Range } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import type { FigureAttrs } from "#lib/edit/content/figure.ts";

export type BlockKind =
  | "paragraph"
  | "heading2"
  | "heading3"
  | "heading4"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "codeBlock";

export const BLOCK_KINDS: { kind: BlockKind; label: string }[] = [
  { kind: "paragraph", label: "Text" },
  { kind: "heading2", label: "Heading 2" },
  { kind: "heading3", label: "Heading 3" },
  { kind: "heading4", label: "Heading 4" },
  { kind: "bulletList", label: "Bullet list" },
  { kind: "orderedList", label: "Numbered list" },
  { kind: "blockquote", label: "Quote" },
  { kind: "codeBlock", label: "Code block" },
];

const KIND_BY_TYPE: Record<string, BlockKind> = {
  paragraph: "paragraph",
  bulletList: "bulletList",
  orderedList: "orderedList",
  blockquote: "blockquote",
  codeBlock: "codeBlock",
};

/** Top-level node types whose text can be turned into another block kind. */
const TEXT_BLOCKS = new Set(Object.keys(KIND_BY_TYPE).concat("heading"));

function kindOfNode(name: string, level: unknown): BlockKind | null {
  if (name === "heading") {
    return level === 3 ? "heading3" : level === 4 ? "heading4" : "heading2";
  }
  return KIND_BY_TYPE[name] ?? null;
}

/** The position of the top-level block holding the selection. */
export function topLevelPos(editor: Editor): number {
  const { $from } = editor.state.selection;
  return $from.depth === 0 ? $from.pos : $from.before(1);
}

/** The block kind of the top-level node at `pos`, or null for containers and media. */
export function blockKindAt(editor: Editor, pos: number): BlockKind | null {
  const node = editor.state.doc.nodeAt(pos);
  return node ? kindOfNode(node.type.name, node.attrs.level) : null;
}

export function canTurnInto(editor: Editor, pos: number): boolean {
  const node = editor.state.doc.nodeAt(pos);
  return !!node && TEXT_BLOCKS.has(node.type.name);
}

/** The span from the first to the last text position inside the block at `pos`. */
function textRange(editor: Editor, pos: number) {
  const node = editor.state.doc.nodeAt(pos)!;
  if (node.isTextblock)
    return { from: pos + 1, to: pos + 1 + node.content.size };
  let from = -1;
  let to = -1;
  node.descendants((child, offset) => {
    if (!child.isTextblock) return true;
    const start = pos + 1 + offset + 1;
    if (from < 0) from = start;
    to = start + child.content.size;
    return false;
  });
  return { from, to };
}

/** Converts the whole top-level block at `pos` to `kind`, keeping its text. */
export function turnInto(
  editor: Editor,
  pos: number,
  kind: BlockKind,
): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || !TEXT_BLOCKS.has(node.type.name)) return false;
  if (blockKindAt(editor, pos) === kind) return true;

  const chain = editor
    .chain()
    .setTextSelection(textRange(editor, pos))
    .clearNodes();
  switch (kind) {
    case "paragraph":
      break;
    case "heading2":
    case "heading3":
    case "heading4":
      chain.setNode("heading", { level: Number(kind.slice(-1)) });
      break;
    case "bulletList":
      chain.toggleBulletList();
      break;
    case "orderedList":
      chain.toggleOrderedList();
      break;
    case "blockquote":
      chain.toggleBlockquote();
      break;
    case "codeBlock":
      chain.setNode("codeBlock");
      break;
  }
  return chain.run();
}

/** Swaps the top-level block at `pos` with its neighbour; returns its new position. */
export function moveBlock(
  editor: Editor,
  pos: number,
  direction: -1 | 1,
): number | null {
  const { doc } = editor.state;
  const node = doc.nodeAt(pos);
  const index = doc.resolve(pos).index();
  const sibling = node && doc.maybeChild(index + direction);
  if (!node || !sibling) return null;

  const to = direction < 0 ? pos - sibling.nodeSize : pos + sibling.nodeSize;
  const moved = editor.commands.command(({ tr }) => {
    tr.delete(pos, pos + node.nodeSize);
    tr.insert(to, node);
    return true;
  });
  return moved ? to : null;
}

export function deleteBlock(editor: Editor, pos: number): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return false;
  return editor
    .chain()
    .deleteRange({ from: pos, to: pos + node.nodeSize })
    .run();
}

/**
 * Starts a new block under the one at `pos` holding just a "/", which opens
 * the slash menu at the caret; an already-empty paragraph is reused.
 */
export function openMenuBelow(editor: Editor, pos: number): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return false;
  const reuse = node.type.name === "paragraph" && node.content.size === 0;
  const at = reuse ? pos + 1 : pos + node.nodeSize;
  const slash = { type: "text", text: "/" };
  const chain = editor.chain();
  if (reuse) chain.setTextSelection(at).insertContent(slash);
  else chain.insertContentAt(at, { type: "paragraph", content: [slash] });
  return chain.run();
}

/**
 * Puts a figure where the typed "/query" was, selecting it so its alt and
 * caption can be filled in. A figure that would end its container gets an
 * empty paragraph after it, which is the only way to keep typing below it.
 */
export function insertFigure(
  editor: Editor,
  figure: FigureAttrs,
  range: Range,
): boolean {
  return editor
    .chain()
    .deleteRange(range)
    .command(({ tr, state }) => {
      const { $from } = tr.selection;
      const { figure: figureType, paragraph } = state.schema.nodes;
      const node = figureType!.create(figure);
      const parent = $from.node($from.depth - 1);
      const last = $from.index($from.depth - 1) === parent.childCount - 1;
      const emptyParagraph =
        $from.parent.type === paragraph && $from.parent.content.size === 0;
      const to = $from.after();
      const from = emptyParagraph ? $from.before() : to;
      tr.replaceWith(from, to, last ? [node, paragraph!.create()] : [node]);
      tr.setSelection(NodeSelection.create(tr.doc, from));
      return true;
    })
    .run();
}

/** Points the figure at `pos` at other media, keeping any alt text and caption already written. */
export function replaceFigure(
  editor: Editor,
  pos: number,
  figure: FigureAttrs,
): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (node?.type.name !== "figure") return false;
  return editor.commands.command(({ tr }) => {
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      src: figure.src,
      kind: figure.kind,
      alt: node.attrs.alt ?? figure.alt,
      caption: node.attrs.caption ?? figure.caption,
    });
    return true;
  });
}
