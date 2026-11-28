<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import type { TocItem } from "#lib/tiptap/render.server.ts";
  import { prefersReducedMotion } from "#lib/motion.ts";

  // Mobile contents sheet built on a native <dialog> (showModal), matching
  // Lightbox: top layer, focus trap, Esc-to-close and an inert background for
  // free. The trigger lives in ProjectMobileBar. `activeId` comes from the
  // page-level scroll-spy (see toc-spy.svelte.ts).
  interface Props {
    toc: TocItem[];
    activeId: string;
    open?: boolean;
  }

  let { toc, activeId, open = $bindable(false) }: Props = $props();

  let dialog = $state<HTMLDialogElement | null>(null);

  // Keeping the dialog mounted lets the open/close transitions play (see the
  // :global rules below).
  $effect(() => {
    const d = dialog;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  });

  function jump(id: string) {
    open = false;
    // scroll-margin-top on the heading keeps it clear of the viewport top.
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  const jumpItem = css({
    display: "flex",
    alignItems: "center",
    w: "full",
    minH: "48px",
    textAlign: "left",
    fontFamily: "schibsted",
    fontSize: "16px",
    lineHeight: "1.35",
    color: "text.secondary",
    bg: "transparent",
    border: "none",
    borderLeftWidth: "2px",
    borderColor: "transparent",
    cursor: "pointer",
    transition:
      "color {durations.fast} {easings.standard}, background-color {durations.fast} {easings.standard}, border-color {durations.fast} {easings.standard}",
    _hover: { color: "text.primary" },
    _active: { bg: "surface.secondary" },
    _motionReduce: { transition: "none" },
  });
  const jumpItemActive = css({
    color: "text.primary",
    fontWeight: "600",
    borderColor: "var(--accent)",
  });
</script>

<dialog
  bind:this={dialog}
  class="rd-toc-sheet"
  aria-label="Contents"
  onclose={() => (open = false)}
  onclick={(e) => {
    if (e.target === dialog) open = false;
  }}
>
  <div
    class={css({
      textStyle: "type.ui",
      fontWeight: "600",
      color: "text.primary",
    })}
  >
    Contents
  </div>
  <ul
    class={css({
      mt: "8px",
      display: "flex",
      flexDirection: "column",
      listStyle: "none",
      p: "0",
      m: "0",
    })}
  >
    {#each toc as item (item.id)}
      <li>
        <button
          class={cx(jumpItem, item.id === activeId && jumpItemActive)}
          style="padding-left: {item.level === 2 ? 14 : 26}px"
          aria-current={item.id === activeId ? "true" : undefined}
          onclick={() => jump(item.id)}
        >
          {item.text}
        </button>
      </li>
    {/each}
  </ul>
</dialog>

<style>
  /* `:global` so Svelte's CSS pruning keeps the `[open]` / `::backdrop` state
     selectors (no static markup matches them); the class is unique to this
     component, so it stays effectively scoped. Mirrors Lightbox. */
  :global(dialog.rd-toc-sheet) {
    position: fixed;
    inset: auto 0 0 0;
    width: 100%;
    max-width: 100%;
    max-height: 70vh;
    margin: 0;
    padding: 20px 20px calc(16px + env(safe-area-inset-bottom));
    border: none;
    border-radius: 16px 16px 0 0;
    background: var(--colors-surface);
    color: var(--colors-text-primary);
    overflow-y: auto;
    transform: translateY(100%);
    transition:
      transform var(--durations-base) var(--easings-standard),
      overlay var(--durations-base) var(--easings-standard) allow-discrete,
      display var(--durations-base) var(--easings-standard) allow-discrete;
  }
  :global(dialog.rd-toc-sheet[open]) {
    transform: translateY(0);
  }
  @starting-style {
    :global(dialog.rd-toc-sheet[open]) {
      transform: translateY(100%);
    }
  }
  :global(dialog.rd-toc-sheet::backdrop) {
    background: rgba(9, 9, 11, 0.55);
    opacity: 0;
    transition:
      opacity var(--durations-base) var(--easings-standard),
      overlay var(--durations-base) var(--easings-standard) allow-discrete,
      display var(--durations-base) var(--easings-standard) allow-discrete;
  }
  :global(dialog.rd-toc-sheet[open]::backdrop) {
    opacity: 1;
  }
  @starting-style {
    :global(dialog.rd-toc-sheet[open]::backdrop) {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(dialog.rd-toc-sheet),
    :global(dialog.rd-toc-sheet::backdrop) {
      transition: none;
    }
  }
</style>
