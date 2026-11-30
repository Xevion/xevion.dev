import StarterKit from "@tiptap/starter-kit";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { UniqueID } from "@tiptap/extension-unique-id";
import { createLowlight, common } from "lowlight";
import type { Extensions } from "@tiptap/core";
import {
  Callout,
  Details,
  Figure,
  Gloss,
  HighlightableCode,
  Sidenote,
  starterKitOptions,
  uniqueIdOptions,
} from "#lib/tiptap/extensions.ts";
import {
  codeBlockView,
  detailsView,
  figureView,
} from "#lib/edit/content/node-views.ts";

const lowlight = createLowlight(common);

/**
 * The editor's document schema. It is the published schema with a lowlight code
 * block and node views for the nodes that need inline controls; the node and
 * mark definitions themselves come from the shared module, so a document the
 * editor emits is one the write path accepts.
 */
export const contentSchema: Extensions = [
  StarterKit.configure({ ...starterKitOptions, codeBlock: false }),
  CodeBlockLowlight.extend({
    addNodeView() {
      return codeBlockView((language) => lowlight.registered(language));
    },
  }).configure({ lowlight, defaultLanguage: null }),
  HighlightableCode,
  UniqueID.configure(uniqueIdOptions),
  Figure.extend({
    addNodeView() {
      return figureView();
    },
  }),
  Gloss,
  Sidenote,
  Callout,
  Details.extend({
    addNodeView() {
      return detailsView();
    },
  }),
];
