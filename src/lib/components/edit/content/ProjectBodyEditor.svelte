<script lang="ts">
  import { onMount, mount, unmount } from "svelte";
  import { Editor, type Range } from "@tiptap/core";
  import { DragHandle } from "@tiptap/extension-drag-handle";
  import { offset } from "@floating-ui/dom";
  import { getLogger } from "@logtape/logtape";
  import { css, cx } from "#styled-system/css";
  import { prose } from "#styled-system/recipes";
  import { getProjectContent } from "#lib/api.ts";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";
  import { detailsMotion } from "#lib/components/project/details-motion.ts";
  import { focusRing, outlineButton } from "#lib/components/home/styles.ts";
  import { bodyDraft } from "#lib/edit/content/body-draft.svelte.ts";
  import {
    bodySignature,
    toEditorBody,
    toWireBody,
    type BodyDoc,
  } from "#lib/edit/content/body.ts";
  import {
    insertFigure,
    openMenuBelow,
    replaceFigure,
  } from "#lib/edit/content/blocks.ts";
  import {
    EditorState,
    type MarkPanel,
  } from "#lib/edit/content/editor-state.svelte.ts";
  import { contentSchema } from "#lib/edit/content/extensions.ts";
  import type { FigureAttrs } from "#lib/edit/content/figure.ts";
  import {
    ActiveBlock,
    BodyPlaceholder,
    ContentShortcuts,
  } from "#lib/edit/content/plugins.ts";
  import { SlashCommand } from "#lib/edit/content/slash.svelte.ts";
  import { trackViewport } from "#lib/edit/content/viewport.svelte.ts";
  import { projectDraft } from "#lib/edit/project-draft.svelte.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import BlockGutter from "#lib/components/edit/content/BlockGutter.svelte";
  import BlockMenu from "#lib/components/edit/content/BlockMenu.svelte";
  import MediaPicker from "#lib/components/edit/content/MediaPicker.svelte";
  import MobileToolbar from "#lib/components/edit/content/MobileToolbar.svelte";
  import NodeBars from "#lib/components/edit/content/NodeBars.svelte";
  import SelectionBubble from "#lib/components/edit/content/SelectionBubble.svelte";

  const logger = getLogger(["edit", "content", "editor"]);

  interface Props {
    project: ApiProjectDetail;
    /** The published HTML, shown until the document has loaded. */
    html: string | null;
  }

  let { project, html }: Props = $props();

  let status = $state<"loading" | "ready" | "failed">("loading");
  let failure = $state<string | null>(null);
  let host = $state<HTMLElement>();
  let view = $state.raw<EditorState | null>(null);

  let panel = $state<MarkPanel | null>(null);
  let blockMenu = $state.raw<{ pos: number; anchor: Element } | null>(null);
  let picker = $state.raw<{ range: Range } | { replace: number } | null>(null);
  let toolbar = $state<HTMLElement | null>(null);

  const busy = $derived(
    panel !== null || blockMenu !== null || picker !== null,
  );

  let editor = $state.raw<Editor | null>(null);
  let baseline = "";
  let baselineDoc: BodyDoc = { type: "doc" };
  let hoveredPos = -1;
  let destroyed = false;
  let stopViewport: (() => void) | undefined;
  const gutters: (() => void)[] = [];
  let detachDraft: (() => void) | undefined;

  const proseClass = cx("project-detail", prose());

  function syncDirty() {
    if (!editor) return;
    bodyDraft.setDirty(bodySignature(editor.getJSON()) !== baseline);
  }

  function rebase(doc: BodyDoc) {
    if (!editor) return;
    baselineDoc = doc;
    baseline = bodySignature(doc);
    syncDirty();
  }

  function unmountGutters() {
    for (const stop of gutters.splice(0)) stop();
  }

  function topLevelPosOf(instance: Editor, node: unknown): number {
    let found = -1;
    instance.state.doc.forEach((child, at) => {
      if (child === node) found = at;
    });
    return found;
  }

  function create(doc: BodyDoc) {
    if (!host) return;
    let invalid = false;
    const instance = new Editor({
      element: host,
      extensions: [
        ...contentSchema,
        ActiveBlock,
        BodyPlaceholder,
        ContentShortcuts.configure({
          onLink: () => {
            const { selection } = instance.state;
            if (!selection.empty || instance.isActive("link")) panel = "link";
          },
          onSave: () => editing.bar?.save(),
        }),
        SlashCommand.configure({
          pickMedia: (range) => {
            instance.commands.deleteRange(range);
            picker = { range: { from: range.from, to: range.from } };
          },
        }),
        DragHandle.configure({
          nested: false,
          render: () => {
            const element = document.createElement("div");
            element.style.visibility = "hidden";
            element.style.pointerEvents = "none";
            element.addEventListener("mouseleave", (event) => {
              const next = event.relatedTarget;
              if (blockMenu || element.dataset.dragging === "true") return;
              if (next instanceof Node && instance.view.dom.contains(next))
                return;
              instance.view.dispatch(
                instance.state.tr.setMeta("hideDragHandle", true),
              );
            });
            const app = mount(BlockGutter, {
              target: element,
              props: {
                oninsert: () => {
                  if (hoveredPos < 0) return;
                  openMenuBelow(instance, hoveredPos);
                  instance.commands.focus();
                },
                onmenu: (anchor: HTMLElement) => {
                  if (blockMenu) blockMenu = null;
                  else if (hoveredPos >= 0)
                    blockMenu = { pos: hoveredPos, anchor };
                },
              },
            });
            gutters.push(() => void unmount(app));
            return element;
          },
          computePositionConfig: {
            placement: "left-start",
            strategy: "absolute",
            middleware: [offset(6)],
          },
          onNodeChange: ({ node }) => {
            hoveredPos = node ? topLevelPosOf(instance, node) : -1;
          },
        }),
      ],
      content: toEditorBody(doc),
      enableContentCheck: true,
      onContentError: () => (invalid = true),
      editorProps: {
        attributes: { class: proseClass, "aria-label": "Project body" },
        scrollMargin: { top: 96, right: 0, bottom: 160, left: 0 },
        scrollThreshold: { top: 96, right: 0, bottom: 160, left: 0 },
      },
      onUpdate: syncDirty,
    });

    if (invalid) {
      instance.destroy();
      unmountGutters();
      failure =
        "This body uses content the editor can't open. Edit it with the CLI instead.";
      status = "failed";
      return;
    }

    editor = instance;
    baselineDoc = doc;
    baseline = bodySignature(instance.getJSON());
    detachDraft = bodyDraft.attach({
      snapshot: () => toWireBody(instance.getJSON()),
      saved: (saved) => rebase(saved),
      revert: () => {
        instance.commands.setContent(toEditorBody(baselineDoc));
        syncDirty();
      },
    });
    view = new EditorState(instance);
    stopViewport = trackViewport();
    status = "ready";
  }

  async function load() {
    failure = null;
    const result = await getProjectContent(project.id);
    if (destroyed) return;
    if (result.isErr()) {
      logger.warn("Body load failed", { error: result.error });
      failure = result.error.message;
      status = "failed";
      return;
    }
    create(result.value);
  }

  async function reload() {
    if (!editor) return;
    if (!confirm("Discard your unsaved edits and load the latest saved body?"))
      return;
    const result = await getProjectContent(project.id);
    if (result.isErr() || !editor) {
      if (result.isErr()) bodyDraft.fail(result.error);
      return;
    }
    editor.commands.setContent(toEditorBody(result.value));
    rebase(result.value);
    bodyDraft.clearError();
  }

  onMount(() => {
    void load();
    return () => {
      destroyed = true;
      detachDraft?.();
      stopViewport?.();
      view?.destroy();
      editor?.destroy();
      unmountGutters();
    };
  });

  function pick(figure: FigureAttrs) {
    const target = picker;
    picker = null;
    if (!editor || !target) return;
    if ("replace" in target) replaceFigure(editor, target.replace, figure);
    else insertFigure(editor, figure, target.range);
    editor.commands.focus();
  }

  const notice = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "8px 12px",
    mb: "16px",
    px: "14px",
    py: "10px",
    rounded: "12px",
    borderWidth: "1px",
    borderColor: "red.200",
    bg: "red.50",
    color: "red.700",
    textStyle: "type.small",
    fontWeight: "500",
    _dark: { borderColor: "red.900", bg: "red.950", color: "red.300" },
  });
  const noticeButton = cx(
    focusRing,
    outlineButton,
    css({ h: "36px", px: "12px", textStyle: "type.small", md: { h: "32px" } }),
  );
</script>

{#if bodyDraft.error}
  <div role="alert" class={notice}>
    <span class={css({ flex: "1", minW: "12rem" })}>
      {#if bodyDraft.conflict}
        The body was saved elsewhere since you opened it. Reload to see that
        version (your edits here are discarded), or overwrite it with yours.
      {:else}
        {bodyDraft.error}
      {/if}
    </span>
    {#if bodyDraft.conflict}
      <button type="button" class={noticeButton} onclick={() => void reload()}
        >Reload latest</button
      >
      <button
        type="button"
        class={noticeButton}
        onclick={() => void projectDraft.save(project)}>Overwrite</button
      >
    {/if}
  </div>
{/if}

{#if status === "failed"}
  <div role="alert" class={notice}>
    <span class={css({ flex: "1", minW: "12rem" })}>
      Couldn't open the body for editing{failure ? `: ${failure}` : ""}
    </span>
    <button
      type="button"
      class={noticeButton}
      onclick={() => {
        status = "loading";
        void load();
      }}>Try again</button
    >
  </div>
{/if}

{#if status !== "ready" && html}
  <div {@attach detailsMotion} class={proseClass}>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- server-rendered, sanitized TipTap output -->
    {@html html}
  </div>
{/if}

<div
  bind:this={host}
  hidden={status !== "ready"}
  class={css({ position: "relative" })}
></div>

{#if view && editor}
  <NodeBars {view} onreplace={(pos) => (picker = { replace: pos })} />
  <SelectionBubble
    {view}
    {panel}
    onpanel={(next) => {
      panel = next;
      if (next === null) editor?.commands.focus();
    }}
    fixedAnchor={toolbar}
  />
  <MobileToolbar
    {view}
    {busy}
    {panel}
    onpanel={(next) => (panel = next)}
    onblock={(anchor, pos) => (blockMenu = { pos, anchor })}
    bind:element={toolbar}
  />
  {#if blockMenu}
    <BlockMenu
      {editor}
      pos={blockMenu.pos}
      anchor={blockMenu.anchor}
      onclose={() => (blockMenu = null)}
    />
  {/if}
  {#if picker}
    <MediaPicker
      projectId={project.id}
      media={project.media}
      onpick={pick}
      onclose={() => {
        picker = null;
        editor?.commands.focus();
      }}
    />
  {/if}
{/if}

<style>
  /* The block controls hide when the pointer leaves the editor element, so the
     margin band they sit in is padding, cancelled by an equal negative margin. */
  :global(.project-detail.ProseMirror) {
    --band: 0px;
    margin-left: calc(-1 * var(--band));
    padding-left: var(--band);
    outline: none;
  }
  @media (min-width: 768px) and (not (pointer: coarse)) {
    :global(.project-detail.ProseMirror) {
      --band: 48px;
    }
  }
  @media (min-width: 1024px) and (not (pointer: coarse)) {
    :global(.project-detail.ProseMirror) {
      --band: 56px;
    }
  }
  :global(.project-detail.ProseMirror:has(> p.is-empty:only-child)::after) {
    content: "";
    position: absolute;
    inset: -8px -8px -8px calc(var(--band) - 8px);
    outline: 1.5px dashed var(--colors-zinc-400);
    border-radius: 12px;
    pointer-events: none;
  }
  :global(
    .dark .project-detail.ProseMirror:has(> p.is-empty:only-child)::after
  ) {
    outline-color: var(--colors-zinc-600);
  }
  :global(.project-detail p.is-empty::before) {
    content: attr(data-placeholder);
    float: left;
    height: 0;
    pointer-events: none;
    color: var(--colors-text-tertiary);
  }

  :global(.project-detail .ProseMirror-selectednode),
  :global(.project-detail.ProseMirror-focused .rd-callout[data-active]),
  :global(.project-detail.ProseMirror-focused .rd-details[data-active]),
  :global(.project-detail.ProseMirror-focused .rd-sidenote[data-active]) {
    outline: 2px solid var(--colors-zinc-900);
    outline-offset: 3px;
  }
  :global(.dark .project-detail .ProseMirror-selectednode),
  :global(.dark .project-detail.ProseMirror-focused .rd-callout[data-active]),
  :global(.dark .project-detail.ProseMirror-focused .rd-details[data-active]),
  :global(.dark .project-detail.ProseMirror-focused .rd-sidenote[data-active]) {
    outline-color: var(--colors-zinc-100);
  }
  :global(.project-detail .rd-codeblock.ProseMirror-selectednode) {
    outline-offset: 2px;
  }
  :global(.ProseMirror-gapcursor::after) {
    border-top-color: currentColor !important;
  }
  :global(.dark .prosemirror-dropcursor-block),
  :global(.dark .prosemirror-dropcursor-inline) {
    background-color: var(--colors-zinc-100) !important;
  }

  :global(.project-detail .rd-codeblock) {
    position: relative;
  }
  :global(.project-detail .rd-codeblock .rd-lang) {
    appearance: none;
    -webkit-appearance: none;
    max-width: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    line-height: inherit;
    text-transform: inherit;
    cursor: pointer;
  }
  :global(.project-detail .rd-codeblock .rd-lang option) {
    color: initial;
    letter-spacing: normal;
    text-transform: none;
  }
  :global(.project-detail .rd-codeblock-head[data-chip]) {
    position: absolute;
    top: 6px;
    right: 6px;
    z-index: 1;
    padding: 2px 8px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.08);
    opacity: 0;
    transition: opacity var(--durations-fast) var(--easings-standard);
  }
  :global(.project-detail .rd-codeblock:hover > .rd-codeblock-head[data-chip]),
  :global(
    .project-detail .rd-codeblock[data-active] > .rd-codeblock-head[data-chip]
  ),
  :global(.project-detail .rd-codeblock-head[data-chip]:focus-within) {
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.project-detail .rd-codeblock-head[data-chip]) {
      transition: none;
    }
  }
  :global(.project-detail .rd-codeblock .shiki) {
    caret-color: var(--colors-zinc-100);
  }

  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-comment),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-code),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-formula
  ) {
    color: #8b949e !important;
    font-style: italic;
  }
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-keyword),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-doctag),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-type),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-template-tag
  ),
  :global(
    .project-detail
      .rd-codeblock:not([data-plain])
      .shiki
      .hljs-template-variable
  ),
  :global(
    .project-detail
      .rd-codeblock:not([data-plain])
      .shiki
      .hljs-variable.language_
  ) {
    color: #ff7b72 !important;
  }
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-title) {
    color: #d2a8ff !important;
  }
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-attr),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-attribute
  ),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-literal),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-meta),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-number),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-operator
  ),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-variable
  ),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-selector-attr
  ),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-selector-class
  ),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-selector-id
  ) {
    color: #79c0ff !important;
  }
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-string),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-regexp) {
    color: #a5d6ff !important;
  }
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-built_in
  ),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-symbol) {
    color: #ffa657 !important;
  }
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-name),
  :global(.project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-quote),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-selector-tag
  ),
  :global(
    .project-detail .rd-codeblock:not([data-plain]) .shiki .hljs-selector-pseudo
  ) {
    color: #7ee787 !important;
  }

  :global(.project-detail .rd-details > summary) {
    cursor: default;
  }
  :global(.project-detail .rd-details .rd-summary) {
    flex: 1;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font: inherit;
  }
  :global(.project-detail .rd-details .rd-summary::placeholder) {
    color: var(--colors-text-tertiary);
  }
  :global(.project-detail .rd-details .rd-open-toggle) {
    position: relative;
    flex-shrink: 0;
    height: 24px;
    padding: 0 10px;
    border: 1px solid var(--colors-border);
    border-radius: 999px;
    background: transparent;
    color: var(--colors-text-secondary);
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    cursor: pointer;
  }
  :global(.project-detail .rd-details .rd-open-toggle::after) {
    content: "";
    position: absolute;
    inset: -10px -4px;
  }
  :global(.project-detail .rd-details .rd-open-toggle[aria-pressed="true"]) {
    background: var(--colors-bg-secondary);
    color: var(--colors-text-primary);
  }
  :global(
    .dark .project-detail .rd-details .rd-open-toggle[aria-pressed="true"]
  ) {
    background: var(--colors-zinc-800);
  }
  :global(.project-detail .rd-figure-missing) {
    display: grid;
    place-items: center;
    min-height: 120px;
    color: var(--colors-text-tertiary);
    font-size: 13px;
  }
</style>
