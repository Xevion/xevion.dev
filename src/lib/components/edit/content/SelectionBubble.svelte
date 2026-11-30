<script lang="ts">
  import { untrack } from "svelte";
  import { TextSelection } from "@tiptap/pm/state";
  import { css, cx } from "#styled-system/css";
  import { codeLanguages } from "#lib/tiptap/languages.ts";
  import { codeTokens } from "#lib/tiptap/code-tokens.ts";
  import { resolveLinkInput } from "#lib/edit/content/link.ts";
  import type {
    EditorState,
    MarkPanel,
  } from "#lib/edit/content/editor-state.svelte.ts";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { textInput } from "#lib/components/edit/drawer/styles.ts";
  import Panel from "#lib/components/edit/content/Panel.svelte";
  import {
    barButton,
    barDivider,
    rowLabel,
    selectClass,
  } from "#lib/components/edit/content/styles.ts";
  import IconBold from "~icons/lucide/bold";
  import IconItalic from "~icons/lucide/italic";
  import IconStrike from "~icons/lucide/strikethrough";
  import IconCode from "~icons/lucide/code";
  import IconLink from "~icons/lucide/link";
  import IconGloss from "~icons/lucide/message-square-text";
  import IconUnlink from "~icons/lucide/unlink";

  interface Props {
    view: EditorState;
    panel: MarkPanel | null;
    onpanel: (panel: MarkPanel | null) => void;
    /** Where the panel sits when it is not following the selection (the touch toolbar). */
    fixedAnchor?: Element | null;
  }

  let { view, panel, onpanel, fixedAnchor = null }: Props = $props();

  const editor = $derived(view.editor);

  const inCodeBlock = $derived(view.isActive("codeBlock"));
  const linkOn = $derived(view.isActive("link"));
  const glossOn = $derived(view.isActive("gloss"));
  const codeOn = $derived(view.isActive("code"));
  const textSelected = $derived(
    view.selection instanceof TextSelection && !view.selection.empty,
  );

  let inside = $state(false);

  const wanted = $derived(
    !inCodeBlock &&
      (panel !== null ||
        linkOn ||
        glossOn ||
        codeOn ||
        (textSelected && !fixedAnchor)),
  );
  const open = $derived(wanted && (view.focused || inside || panel !== null));

  const selectionAnchor = {
    getBoundingClientRect: () => {
      const { from, to } = editor.state.selection;
      const a = editor.view.coordsAtPos(from);
      const b = editor.view.coordsAtPos(to);
      const left = Math.min(a.left, b.left);
      const top = Math.min(a.top, b.top);
      return new DOMRect(
        left,
        top,
        Math.max(a.right, b.right) - left,
        Math.max(a.bottom, b.bottom) - top,
      );
    },
    get contextElement() {
      return editor.view.dom;
    },
  };

  const anchor = $derived(fixedAnchor ?? selectionAnchor);

  const currentHref = $derived(
    (view.attrs("link").href as string | undefined) ?? "",
  );
  const currentNote = $derived(
    (view.attrs("gloss").note as string | undefined) ?? "",
  );
  const codeLang = $derived(
    (view.attrs("code").lang as string | null) ?? "text",
  );
  const codeToken = $derived((view.attrs("code").token as string | null) ?? "");

  let href = $state("");
  let note = $state("");
  let message = $state<string | null>(null);
  let field = $state<HTMLInputElement>();
  let range: { from: number; to: number } | null = null;

  $effect(() => {
    if (panel === null) return;
    untrack(() => {
      range = {
        from: editor.state.selection.from,
        to: editor.state.selection.to,
      };
      href = currentHref;
      note = currentNote;
      message = null;
    });
    queueMicrotask(() => field?.focus());
  });

  function restore() {
    const chain = editor.chain().focus();
    if (range) chain.setTextSelection(range);
    return chain;
  }

  function applyLink(): boolean {
    const result = resolveLinkInput(href, currentHref);
    if (result.kind === "invalid") {
      message = "Links start with https://, http:// or mailto:";
      return false;
    }
    if (result.kind === "remove")
      restore().extendMarkRange("link").unsetLink().run();
    else if (result.kind === "set")
      restore().extendMarkRange("link").setLink({ href: result.href }).run();
    return true;
  }

  function applyGloss() {
    const text = note.trim();
    const chain = restore().extendMarkRange("gloss");
    if (text === "") chain.unsetMark("gloss").run();
    else chain.setMark("gloss", { note: text }).run();
  }

  function submit() {
    if (panel === "link") {
      if (!applyLink()) return;
    } else applyGloss();
    onpanel(null);
  }

  function close() {
    if (panel === "link" && href.trim() !== "" && href.trim() !== currentHref)
      applyLink();
    else if (panel === "gloss" && note.trim() !== currentNote) applyGloss();
    onpanel(null);
  }

  function removeLink() {
    restore().extendMarkRange("link").unsetLink().run();
    onpanel(null);
  }

  function setCodeAttrs(attrs: { lang: string | null; token: string | null }) {
    editor
      .chain()
      .focus()
      .extendMarkRange("code")
      .updateAttributes("code", attrs)
      .run();
  }

  const keep = (event: Event) => event.preventDefault();
  const canLink = $derived(textSelected || linkOn);
  const canGloss = $derived(textSelected || glossOn);

  const marks = $derived([
    {
      id: "bold",
      label: "Bold",
      Icon: IconBold,
      on: view.isActive("bold"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      id: "italic",
      label: "Italic",
      Icon: IconItalic,
      on: view.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      id: "strike",
      label: "Strikethrough",
      Icon: IconStrike,
      on: view.isActive("strike"),
      run: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      id: "code",
      label: "Inline code",
      Icon: IconCode,
      on: codeOn,
      run: () => editor.chain().focus().toggleCode().run(),
    },
    {
      id: "link",
      label: "Link",
      Icon: IconLink,
      on: linkOn,
      disabled: !canLink,
      run: () => onpanel(panel === "link" ? null : "link"),
    },
    {
      id: "gloss",
      label: "Gloss",
      Icon: IconGloss,
      on: glossOn,
      disabled: !canGloss,
      run: () => onpanel(panel === "gloss" ? null : "gloss"),
    },
  ]);

  const input = cx(
    textInput,
    css({
      w: "15rem",
      fontFamily: "geist",
      md: { fontSize: "13px", h: "32px" },
    }),
  );
</script>

{#if open}
  <Panel
    {anchor}
    label="Text formatting"
    placement="top"
    gap={10}
    revision={view.revision}
    onclose={panel ? close : undefined}
    class={css({ display: "flex", flexDirection: "column", gap: "4px" })}
  >
    <div
      role="presentation"
      onfocusin={() => (inside = true)}
      onfocusout={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          inside = false;
      }}
      class={css({ display: "flex", flexDirection: "column", gap: "4px" })}
    >
      {#if !fixedAnchor}
        <div
          role="toolbar"
          aria-label="Formatting"
          class={css({ display: "flex", alignItems: "center", gap: "2px" })}
        >
          {#each marks as item (item.id)}
            {#if item.id === "link"}<span aria-hidden="true" class={barDivider}
              ></span>{/if}
            <button
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-pressed={item.on}
              disabled={item.disabled}
              onmousedown={keep}
              onclick={item.run}
              class={cx(focusRing, barButton)}
            >
              <item.Icon
                aria-hidden="true"
                class={css({ w: "16px", h: "16px" })}
              />
            </button>
          {/each}
        </div>
      {/if}

      {#if panel === "link"}
        <form
          onsubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          class={css({ display: "flex", alignItems: "center", gap: "4px" })}
        >
          <input
            bind:this={field}
            bind:value={href}
            type="text"
            inputmode="url"
            autocapitalize="off"
            spellcheck="false"
            aria-label="Link address"
            placeholder="https://"
            aria-invalid={message ? true : undefined}
            class={input}
          />
          {#if linkOn}
            <button
              type="button"
              aria-label="Remove link"
              title="Remove link"
              onclick={removeLink}
              class={cx(focusRing, barButton)}
            >
              <IconUnlink
                aria-hidden="true"
                class={css({ w: "16px", h: "16px" })}
              />
            </button>
          {/if}
        </form>
        {#if message}
          <div
            role="alert"
            class={css({
              textStyle: "type.small",
              color: "red.600",
              px: "4px",
              _dark: { color: "red.400" },
            })}
          >
            {message}
          </div>
        {/if}
      {:else if panel === "gloss"}
        <form
          onsubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          class={css({ display: "flex", flexDirection: "column", gap: "2px" })}
        >
          <label class={rowLabel} for="gloss-note"
            >Hover note (empty removes it)</label
          >
          <input
            id="gloss-note"
            bind:this={field}
            bind:value={note}
            type="text"
            aria-label="Gloss note"
            placeholder="What this means"
            class={input}
          />
        </form>
      {/if}

      {#if codeOn}
        <div class={css({ display: "flex", gap: "4px", alignItems: "center" })}>
          <select
            aria-label="Inline code language"
            value={codeLang}
            onchange={(event) => {
              const lang = event.currentTarget.value;
              setCodeAttrs({
                lang: lang === "text" ? null : lang,
                token: null,
              });
            }}
            class={selectClass}
          >
            {#each codeLanguages as lang (lang.id)}
              <option value={lang.id}>{lang.label}</option>
            {/each}
          </select>
          <select
            aria-label="Inline code token"
            value={codeToken}
            onchange={(event) => {
              const token = event.currentTarget.value;
              setCodeAttrs({ lang: null, token: token === "" ? null : token });
            }}
            class={selectClass}
          >
            <option value="">No token</option>
            {#each codeTokens as token (token.id)}
              <option value={token.id}>{token.label}</option>
            {/each}
          </select>
        </div>
      {/if}
    </div>
  </Panel>
{/if}
