<script lang="ts">
  import type { Editor } from "@tiptap/core";
  import { css, cx } from "#styled-system/css";
  import { codeLanguages } from "#lib/tiptap/languages.ts";
  import {
    BLOCK_KINDS,
    blockKindAt,
    canTurnInto,
    deleteBlock,
    moveBlock,
    turnInto,
    type BlockKind,
  } from "#lib/edit/content/blocks.ts";
  import Panel from "#lib/components/edit/content/Panel.svelte";
  import {
    menuRow,
    rowLabel,
    selectClass,
  } from "#lib/components/edit/content/styles.ts";
  import IconCheck from "~icons/lucide/check";
  import IconUp from "~icons/lucide/arrow-up";
  import IconDown from "~icons/lucide/arrow-down";
  import IconTrash from "~icons/lucide/trash-2";

  interface Props {
    editor: Editor;
    /** Document position of the top-level block this menu acts on. */
    pos: number;
    anchor: Element;
    onclose: () => void;
  }

  let { editor, pos, anchor, onclose }: Props = $props();

  const node = $derived(editor.state.doc.nodeAt(pos));
  const current = $derived(blockKindAt(editor, pos));
  const turnable = $derived(canTurnInto(editor, pos));
  const isFirst = $derived(pos === 0);
  const isLast = $derived(
    node ? pos + node.nodeSize >= editor.state.doc.content.size : true,
  );
  const language = $derived(
    node?.type.name === "codeBlock"
      ? ((node.attrs.language as string | null) ?? "text")
      : null,
  );

  const uid = $props.id();
  let root = $state<HTMLElement>();
  let focusInside = false;

  function items(): HTMLElement[] {
    return root
      ? [
          ...root.querySelectorAll<HTMLElement>(
            '[role^="menuitem"]:not(:disabled)',
          ),
        ]
      : [];
  }

  // A keyboard-activated opener hands focus to the first choice; a pointer leaves it in the editor.
  $effect(() => {
    if (!root) return;
    const opener = document.activeElement;
    if (
      !(opener instanceof HTMLElement) ||
      !anchor.contains(opener) ||
      !opener.matches(":focus-visible")
    )
      return;
    queueMicrotask(() => {
      const list = items();
      const first =
        list.find((item) => item.getAttribute("aria-checked") === "true") ??
        list[0];
      if (!first) return;
      first.focus({ preventScroll: true });
      focusInside = true;
    });
  });

  function done(run: () => unknown) {
    run();
    editor.commands.focus();
    onclose();
  }

  function dismiss(reason: "escape" | "outside") {
    onclose();
    if (reason === "escape" || focusInside) editor.commands.focus();
  }

  function setLanguage(value: string) {
    editor.view.dispatch(
      editor.state.tr.setNodeAttribute(
        pos,
        "language",
        value === "text" ? null : value,
      ),
    );
  }

  function onkeydown(event: KeyboardEvent) {
    const target = event.target;
    if (
      !(target instanceof HTMLElement) ||
      !target.matches('[role^="menuitem"]')
    )
      return;
    const list = items();
    const at = list.indexOf(target);
    const last = list.length - 1;
    const next =
      event.key === "ArrowDown"
        ? at >= last
          ? 0
          : at + 1
        : event.key === "ArrowUp"
          ? at <= 0
            ? last
            : at - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1;
    if (next < 0) return;
    event.preventDefault();
    list[next]?.focus({ preventScroll: true });
  }

  function onfocusout(event: FocusEvent & { currentTarget: HTMLElement }) {
    const next = event.relatedTarget;
    if (
      focusInside &&
      next instanceof Node &&
      !event.currentTarget.contains(next)
    )
      dismiss("outside");
  }

  const keep = (event: Event) => event.preventDefault();
</script>

<Panel
  {anchor}
  label="Block menu"
  placement="bottom-start"
  onclose={dismiss}
  class={css({
    w: "224px",
    maxH: "var(--panel-max, 420px)",
    overflowY: "auto",
  })}
>
  <div
    bind:this={root}
    role="presentation"
    {onkeydown}
    {onfocusout}
    class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
  >
    {#if turnable}
      <div id="{uid}-turn" class={rowLabel}>Turn into</div>
      <div
        role="menu"
        aria-labelledby="{uid}-turn"
        class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
      >
        {#each BLOCK_KINDS as item (item.kind)}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={current === item.kind}
            tabindex="-1"
            onmousedown={keep}
            onclick={() =>
              done(() => turnInto(editor, pos, item.kind as BlockKind))}
            class={menuRow}
          >
            <span class={css({ flex: "1" })}>{item.label}</span>
            {#if current === item.kind}
              <IconCheck
                aria-hidden="true"
                class={css({ w: "16px", h: "16px" })}
              />
            {/if}
          </button>
        {/each}
      </div>
    {/if}

    {#if language !== null}
      <div class={cx(rowLabel, css({ mt: "4px" }))}>Language</div>
      <select
        aria-label="Code language"
        value={language}
        onchange={(event) => setLanguage(event.currentTarget.value)}
        class={cx(selectClass, css({ mx: "2px" }))}
      >
        {#each codeLanguages as lang (lang.id)}
          <option value={lang.id}>{lang.label}</option>
        {/each}
      </select>
    {/if}

    <div id="{uid}-block" class={cx(rowLabel, css({ mt: "4px" }))}>Block</div>
    <div
      role="menu"
      aria-labelledby="{uid}-block"
      class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
    >
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        disabled={isFirst}
        onmousedown={keep}
        onclick={() => done(() => moveBlock(editor, pos, -1))}
        class={menuRow}
      >
        <IconUp aria-hidden="true" class={css({ w: "16px", h: "16px" })} />Move
        up
      </button>
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        disabled={isLast}
        onmousedown={keep}
        onclick={() => done(() => moveBlock(editor, pos, 1))}
        class={menuRow}
      >
        <IconDown
          aria-hidden="true"
          class={css({ w: "16px", h: "16px" })}
        />Move down
      </button>
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        onmousedown={keep}
        onclick={() => done(() => deleteBlock(editor, pos))}
        class={cx(
          menuRow,
          css({ color: "red.700", _dark: { color: "red.400" } }),
        )}
      >
        <IconTrash
          aria-hidden="true"
          class={css({ w: "16px", h: "16px" })}
        />Delete block
      </button>
    </div>
  </div>
</Panel>
