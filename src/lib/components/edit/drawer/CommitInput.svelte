<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import {
    errorText,
    monoText,
    textInput,
  } from "#lib/components/edit/drawer/styles.ts";

  interface Props {
    label: string;
    saved: string;
    /** Resolves false when the value was rejected; the input goes back to the saved value. */
    oncommit: (value: string) => boolean | Promise<boolean>;
    error?: string | null;
    mono?: boolean;
    prefix?: string;
    placeholder?: string;
    type?: "text" | "url";
    /** Hides the label visually when the surrounding group already names the field. */
    labelHidden?: boolean;
    width?: string;
  }

  let {
    label,
    saved,
    oncommit,
    error = null,
    mono = false,
    prefix,
    placeholder,
    type = "text",
    labelHidden = false,
    width,
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(saved);
  // svelte-ignore state_referenced_locally
  let lastSaved = saved;
  let busy = false;
  const uid = $props.id();
  const errorId = `${uid}-error`;

  $effect(() => {
    if (saved !== lastSaved) {
      lastSaved = saved;
      value = saved;
    }
  });

  async function commit() {
    const next = value.trim();
    if (busy || next === saved) {
      value = next;
      return;
    }
    busy = true;
    value = next;
    const accepted = await oncommit(next);
    busy = false;
    if (accepted === false) value = saved;
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      void commit();
    } else if (event.key === "Escape" && !busy && value.trim() !== saved) {
      // Cancels the edit; the drawer only closes on an Escape nothing here took.
      event.preventDefault();
      value = saved;
    }
  }
</script>

<div
  class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
  style:width
>
  <label
    class={css({
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      textStyle: "type.ui",
      fontWeight: "600",
      color: "text.primary",
    })}
  >
    <span class={labelHidden ? css({ srOnly: true }) : undefined}>{label}</span>
    {#if prefix}
      <span
        class={cx(
          textInput,
          css({
            display: "flex",
            alignItems: "center",
            p: "0",
            pl: "12px",
            overflow: "hidden",
            _focusWithin: {
              outline: "2px solid",
              outlineColor: "zinc.400",
              outlineOffset: "2px",
              _dark: { outlineColor: "zinc.500" },
            },
          }),
          mono && monoText,
        )}
        data-invalid={error ? "" : undefined}
      >
        <span class={css({ color: "text.tertiary" })} aria-hidden="true"
          >{prefix}</span
        >
        <input
          bind:value
          {type}
          {placeholder}
          {onkeydown}
          onblur={commit}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          autocomplete="off"
          spellcheck="false"
          class={css({
            flex: "1",
            minW: "0",
            h: "full",
            border: "none",
            outline: "none",
            bg: "transparent",
            color: "inherit",
            font: "inherit",
            pl: "2px",
            pr: "12px",
          })}
        />
      </span>
    {:else}
      <input
        bind:value
        {type}
        {placeholder}
        {onkeydown}
        onblur={commit}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        autocomplete="off"
        spellcheck="false"
        class={cx(textInput, mono && monoText)}
      />
    {/if}
  </label>
  {#if error}
    <span id={errorId} class={errorText}>{error}</span>
  {/if}
</div>
