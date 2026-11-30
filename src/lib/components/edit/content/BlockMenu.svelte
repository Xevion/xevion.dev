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

  function done(run: () => unknown) {
    run();
    editor.commands.focus();
    onclose();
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

  const keep = (event: Event) => event.preventDefault();
</script>

<Panel
  {anchor}
  label="Block menu"
  placement="bottom-start"
  {onclose}
  class={css({
    w: "224px",
    maxH: "var(--panel-max, 420px)",
    overflowY: "auto",
  })}
>
  <div
    role="menu"
    aria-label="Block"
    class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
  >
    {#if turnable}
      <div class={rowLabel}>Turn into</div>
      {#each BLOCK_KINDS as item (item.kind)}
        <button
          type="button"
          role="menuitemradio"
          aria-checked={current === item.kind}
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

    <div class={cx(rowLabel, css({ mt: "4px" }))}>Block</div>
    <button
      type="button"
      role="menuitem"
      disabled={isFirst}
      onmousedown={keep}
      onclick={() => done(() => moveBlock(editor, pos, -1))}
      class={menuRow}
    >
      <IconUp aria-hidden="true" class={css({ w: "16px", h: "16px" })} />Move up
    </button>
    <button
      type="button"
      role="menuitem"
      disabled={isLast}
      onmousedown={keep}
      onclick={() => done(() => moveBlock(editor, pos, 1))}
      class={menuRow}
    >
      <IconDown aria-hidden="true" class={css({ w: "16px", h: "16px" })} />Move
      down
    </button>
    <button
      type="button"
      role="menuitem"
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
</Panel>
