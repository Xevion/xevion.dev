<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { chrome } from "#lib/edit/content/chrome.svelte.ts";
  import { viewport } from "#lib/edit/content/viewport.svelte.ts";
  import type {
    EditorState,
    MarkPanel,
  } from "#lib/edit/content/editor-state.svelte.ts";
  import {
    BLOCK_KINDS,
    blockKindAt,
    openMenuBelow,
    topLevelPos,
  } from "#lib/edit/content/blocks.ts";
  import { focusRing } from "#lib/components/home/styles.ts";
  import {
    barButton,
    barDivider,
  } from "#lib/components/edit/content/styles.ts";
  import IconPlus from "~icons/lucide/plus";
  import IconBold from "~icons/lucide/bold";
  import IconItalic from "~icons/lucide/italic";
  import IconCode from "~icons/lucide/code";
  import IconLink from "~icons/lucide/link";
  import IconGloss from "~icons/lucide/message-square-text";
  import IconUndo from "~icons/lucide/undo-2";
  import IconRedo from "~icons/lucide/redo-2";
  import IconChevron from "~icons/lucide/chevron-down";
  import IconMore from "~icons/lucide/chevron-right";

  interface Props {
    view: EditorState;
    /** True while a menu or panel is open, which keeps the bar up after the editor loses focus. */
    busy: boolean;
    panel: MarkPanel | null;
    onpanel: (panel: MarkPanel | null) => void;
    onblock: (anchor: HTMLElement, pos: number) => void;
    /** Receives the bar so the link and gloss fields can sit above it. */
    element?: HTMLElement | null;
  }

  let {
    view,
    busy,
    panel,
    onpanel,
    onblock,
    element = $bindable(null),
  }: Props = $props();

  const editor = $derived(view.editor);
  const visible = $derived(viewport.compact && (view.focused || busy));
  const bottom = $derived(
    viewport.keyboard > 0 ? viewport.keyboard : chrome.bottomBar,
  );

  let height = $state(0);
  $effect(() => {
    chrome.toolbar = visible ? height : 0;
    return () => {
      chrome.toolbar = 0;
    };
  });

  const blockLabel = $derived.by(() => {
    void view.selection;
    const kind = blockKindAt(editor, topLevelPos(editor));
    return BLOCK_KINDS.find((item) => item.kind === kind)?.label ?? "Block";
  });

  const hasSelection = $derived(!view.selection.empty);
  const keep = (event: Event) => event.preventDefault();

  let blockButton = $state<HTMLElement>();
  let scroller = $state<HTMLElement>();
  let more = $state({ start: false, end: false });

  function measure() {
    if (!scroller) return;
    const { scrollLeft, scrollWidth, clientWidth } = scroller;
    more = {
      start: scrollLeft > 1,
      end: scrollLeft + clientWidth < scrollWidth - 1,
    };
  }

  $effect(() => {
    if (!scroller) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    for (const child of scroller.children) observer.observe(child);
    return () => observer.disconnect();
  });

  // Keeps a control clear of the edge fades so it is never half hidden under one.
  function reveal(target: EventTarget | null, behavior: "smooth" | "instant") {
    if (!scroller || !(target instanceof HTMLElement)) return;
    const clear = 36;
    const track = scroller.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (box.left < track.left + clear)
      scroller.scrollBy({ left: box.left - track.left - clear, behavior });
    else if (box.right > track.right - clear)
      scroller.scrollBy({ left: box.right - track.right + clear, behavior });
  }

  const fade = css({
    display: "flex",
    alignItems: "center",
    color: "text.tertiary",
    position: "absolute",
    top: "0",
    bottom: "0",
    w: "28px",
    pointerEvents: "none",
    transition: "opacity {durations.fast} {easings.standard}",
    _motionReduce: { transition: "none" },
  });
</script>

{#if visible}
  <div
    bind:this={element}
    bind:clientHeight={height}
    style:bottom="{bottom}px"
    class={css({
      position: "fixed",
      left: "0",
      right: "0",
      zIndex: "40",
      borderTopWidth: "1px",
      borderColor: "border",
      bg: "surface.secondary",
    })}
  >
    <div
      bind:this={scroller}
      role="toolbar"
      aria-label="Formatting"
      tabindex="-1"
      onscroll={measure}
      onfocusin={(event) => reveal(event.target, "smooth")}
      class={css({
        display: "flex",
        alignItems: "center",
        gap: "2px",
        px: "8px",
        py: "4px",
        overflowX: "auto",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      })}
    >
      <button
        type="button"
        aria-label="Insert block"
        onpointerdown={keep}
        onclick={() => openMenuBelow(editor, topLevelPos(editor))}
        class={cx(focusRing, barButton)}
      >
        <IconPlus aria-hidden="true" class={css({ w: "20px", h: "20px" })} />
      </button>
      <span aria-hidden="true" class={barDivider}></span>
      <button
        type="button"
        aria-label="Bold"
        aria-pressed={view.isActive("bold")}
        onpointerdown={keep}
        onclick={() => editor.chain().focus().toggleBold().run()}
        class={cx(focusRing, barButton)}
      >
        <IconBold aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
      <button
        type="button"
        aria-label="Italic"
        aria-pressed={view.isActive("italic")}
        onpointerdown={keep}
        onclick={() => editor.chain().focus().toggleItalic().run()}
        class={cx(focusRing, barButton)}
      >
        <IconItalic aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
      <button
        type="button"
        aria-label="Inline code"
        aria-pressed={view.isActive("code")}
        onpointerdown={keep}
        onclick={() => editor.chain().focus().toggleCode().run()}
        class={cx(focusRing, barButton)}
      >
        <IconCode aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
      <button
        type="button"
        aria-label="Link"
        aria-pressed={view.isActive("link")}
        disabled={!hasSelection && !view.isActive("link")}
        onpointerdown={keep}
        onclick={() => onpanel(panel === "link" ? null : "link")}
        class={cx(focusRing, barButton)}
      >
        <IconLink aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
      <button
        type="button"
        aria-label="Gloss"
        aria-pressed={view.isActive("gloss")}
        disabled={!hasSelection && !view.isActive("gloss")}
        onpointerdown={keep}
        onclick={() => onpanel(panel === "gloss" ? null : "gloss")}
        class={cx(focusRing, barButton)}
      >
        <IconGloss aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
      <span aria-hidden="true" class={barDivider}></span>
      <button
        bind:this={blockButton}
        type="button"
        aria-label="Block type: {blockLabel}"
        onpointerdown={keep}
        onclick={() => {
          if (!blockButton) return;
          reveal(blockButton, "instant");
          onblock(blockButton, topLevelPos(editor));
        }}
        class={cx(focusRing, barButton, css({ px: "12px" }))}
      >
        <span class={css({ maxW: "7rem", truncate: true })}>{blockLabel}</span>
        <IconChevron aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
      </button>
      <span aria-hidden="true" class={barDivider}></span>
      <button
        type="button"
        aria-label="Undo"
        onpointerdown={keep}
        onclick={() => editor.chain().focus().undo().run()}
        class={cx(focusRing, barButton)}
      >
        <IconUndo aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
      <button
        type="button"
        aria-label="Redo"
        onpointerdown={keep}
        onclick={() => editor.chain().focus().redo().run()}
        class={cx(focusRing, barButton)}
      >
        <IconRedo aria-hidden="true" class={css({ w: "18px", h: "18px" })} />
      </button>
    </div>
    <span
      aria-hidden="true"
      style:opacity={more.start ? 1 : 0}
      class={cx(
        fade,
        css({
          left: "0",
          background:
            "linear-gradient(to right, {colors.surface.secondary} 40%, transparent)",
          justifyContent: "flex-start",
        }),
      )}
    >
      <IconMore
        class={css({ w: "16px", h: "16px", ml: "4px", rotate: "180deg" })}
      />
    </span>
    <span
      aria-hidden="true"
      style:opacity={more.end ? 1 : 0}
      class={cx(
        fade,
        css({
          right: "0",
          background:
            "linear-gradient(to left, {colors.surface.secondary} 40%, transparent)",
          justifyContent: "flex-end",
        }),
      )}
    >
      <IconMore class={css({ w: "16px", h: "16px", mr: "4px" })} />
    </span>
  </div>
{/if}
