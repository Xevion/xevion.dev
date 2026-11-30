<script lang="ts">
  import { NodeSelection } from "@tiptap/pm/state";
  import { css, cx } from "#styled-system/css";
  import { figureTextPatch } from "#lib/edit/content/figure.ts";
  import type { EditorState } from "#lib/edit/content/editor-state.svelte.ts";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { textInput } from "#lib/components/edit/drawer/styles.ts";
  import Panel from "#lib/components/edit/content/Panel.svelte";
  import {
    barButton,
    rowLabel,
    segmentButton,
    segmentTrack,
  } from "#lib/components/edit/content/styles.ts";
  import IconTrash from "~icons/lucide/trash-2";
  import IconImage from "~icons/lucide/image";

  interface Props {
    view: EditorState;
    onreplace: (pos: number) => void;
  }

  let { view, onreplace }: Props = $props();

  const editor = $derived(view.editor);
  let inside = $state(false);
  const shown = $derived(view.focused || inside);

  const VARIANTS = [
    { id: "note", label: "Note" },
    { id: "tip", label: "Tip" },
    { id: "warning", label: "Warning" },
  ];

  const callout = $derived.by(() => {
    const { $from: head } = view.selection;
    for (let depth = head.depth; depth > 0; depth--) {
      const node = head.node(depth);
      if (node.type.name === "callout")
        return { pos: head.before(depth), variant: String(node.attrs.variant) };
    }
    return null;
  });

  const figure = $derived.by(() => {
    const { selection } = view;
    if (
      selection instanceof NodeSelection &&
      selection.node.type.name === "figure"
    )
      return {
        pos: selection.from,
        alt: (selection.node.attrs.alt as string | null) ?? "",
        caption: (selection.node.attrs.caption as string | null) ?? "",
      };
    return null;
  });

  const dom = (pos: number) => {
    const node = editor.view.nodeDOM(pos);
    return node instanceof Element ? node : null;
  };
  const calloutDom = $derived(callout ? dom(callout.pos) : null);
  const figureDom = $derived(figure ? dom(figure.pos) : null);

  function setAttr(pos: number, name: string, value: unknown) {
    editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, name, value));
  }

  function patch(pos: number, attrs: Record<string, unknown>) {
    const tr = editor.state.tr;
    for (const [name, value] of Object.entries(attrs))
      tr.setNodeAttribute(pos, name, value);
    editor.view.dispatch(tr);
  }

  function remove(pos: number) {
    const node = editor.state.doc.nodeAt(pos);
    if (!node) return;
    editor
      .chain()
      .deleteRange({ from: pos, to: pos + node.nodeSize })
      .focus()
      .run();
  }

  const keep = (event: Event) => event.preventDefault();
  const leave = (event: FocusEvent) => {
    if (
      !(event.currentTarget as Element).contains(
        event.relatedTarget as Node | null,
      )
    )
      inside = false;
  };
  const input = cx(textInput, css({ md: { h: "32px", fontSize: "13px" } }));
</script>

{#if shown && callout && calloutDom}
  <Panel
    anchor={calloutDom}
    label="Callout"
    placement="top-start"
    gap={8}
    class={css({ display: "flex", alignItems: "center", gap: "6px" })}
  >
    <div
      role="presentation"
      onfocusin={() => (inside = true)}
      onfocusout={leave}
      class={css({ display: "flex", alignItems: "center", gap: "6px" })}
    >
      <div role="radiogroup" aria-label="Callout type" class={segmentTrack}>
        {#each VARIANTS as variant (variant.id)}
          <button
            type="button"
            role="radio"
            aria-checked={callout.variant === variant.id}
            onmousedown={keep}
            onclick={() => setAttr(callout.pos, "variant", variant.id)}
            class={cx(focusRing, segmentButton)}>{variant.label}</button
          >
        {/each}
      </div>
      <button
        type="button"
        aria-label="Remove callout"
        title="Remove callout"
        onmousedown={keep}
        onclick={() => remove(callout.pos)}
        class={cx(focusRing, barButton)}
      >
        <IconTrash aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
      </button>
    </div>
  </Panel>
{/if}

{#if shown && figure && figureDom}
  <Panel
    anchor={figureDom}
    label="Figure"
    placement="bottom"
    gap={10}
    class={css({ w: "min(22rem, calc(100vw - 16px))" })}
  >
    <div
      role="presentation"
      onfocusin={() => (inside = true)}
      onfocusout={leave}
      class={css({
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        p: "4px",
      })}
    >
      <label
        class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
      >
        <span class={rowLabel}>Alt text</span>
        <input
          type="text"
          value={figure.alt}
          oninput={(event) =>
            patch(
              figure.pos,
              figureTextPatch("alt", event.currentTarget.value),
            )}
          class={input}
        />
      </label>
      <label
        class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
      >
        <span class={rowLabel}>Caption</span>
        <input
          type="text"
          value={figure.caption}
          oninput={(event) =>
            patch(
              figure.pos,
              figureTextPatch("caption", event.currentTarget.value),
            )}
          class={input}
        />
      </label>
      <div class={css({ display: "flex", gap: "4px" })}>
        <button
          type="button"
          onclick={() => onreplace(figure.pos)}
          class={cx(focusRing, barButton)}
        >
          <IconImage
            aria-hidden="true"
            class={css({ w: "16px", h: "16px" })}
          />Replace
        </button>
        <button
          type="button"
          onclick={() => remove(figure.pos)}
          class={cx(focusRing, barButton, css({ ml: "auto" }))}
        >
          <IconTrash
            aria-hidden="true"
            class={css({ w: "16px", h: "16px" })}
          />Remove
        </button>
      </div>
    </div>
  </Panel>
{/if}
