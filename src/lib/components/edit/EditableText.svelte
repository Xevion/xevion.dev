<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { normalizeText } from "#lib/edit/payload.ts";

  interface Props {
    /** Last saved text. */
    value: string;
    /** Accessible name; the field has no visible label. */
    label: string;
    multiline?: boolean;
    /** Blur or Enter hands the changed text here; resolve true to accept it. */
    oncommit?: (next: string) => Promise<boolean>;
    /** Fires on every keystroke with the normalized draft. */
    oninput?: (next: string) => void;
    error?: string | null;
    class?: string;
  }

  let {
    value,
    label,
    multiline = false,
    oncommit,
    oninput,
    error = null,
    class: className,
  }: Props = $props();

  let draft = $state<string | null>(null);
  let element = $state<HTMLElement>();

  const shown = $derived(draft ?? value);

  function onInput(next: string | null) {
    draft = next;
    oninput?.(normalizeText(next ?? value, multiline));
  }

  async function commit() {
    const next = normalizeText(shown, multiline);
    if (next === value || !oncommit) return;
    const accepted = await oncommit(next);
    if (accepted && normalizeText(shown, multiline) === next) draft = null;
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      onInput(null);
      element?.blur();
      return;
    }
    if (event.key !== "Enter" || event.isComposing) return;
    if (!multiline) {
      event.preventDefault();
      if (oncommit) element?.blur();
    } else if (event.metaKey || event.ctrlKey) {
      event.preventDefault();
      element?.blur();
    }
  }
</script>

<span class={css({ position: "relative", display: "block", maxW: "full" })}>
  <span
    bind:this={element}
    bind:textContent={() => shown, onInput}
    contenteditable="plaintext-only"
    role="textbox"
    tabindex="0"
    aria-label={label}
    aria-multiline={multiline}
    aria-invalid={error ? true : undefined}
    spellcheck="true"
    {onkeydown}
    onblur={commit}
    class={cx(
      focusRing,
      css({
        display: "block",
        w: "fit-content",
        maxW: "full",
        minW: "1ch",
        minH: "1lh",
        rounded: "4px",
        outlineWidth: "1.5px",
        outlineStyle: "dashed",
        outlineColor: "zinc.400",
        outlineOffset: "6px",
        cursor: "text",
        overflowWrap: "anywhere",
        transition: "outline-color {durations.fast} {easings.standard}",
        _motionReduce: { transition: "none" },
        _hover: { outlineColor: "zinc.500" },
        _focus: { whiteSpace: "pre-wrap" },
        _dark: {
          outlineColor: "zinc.600",
          _hover: { outlineColor: "zinc.400" },
        },
      }),
      multiline && css({ w: "full", whiteSpace: "pre-line" }),
      error &&
        css({
          outlineColor: "red.500",
          _hover: { outlineColor: "red.500" },
          _dark: {
            outlineColor: "red.400",
            _hover: { outlineColor: "red.400" },
          },
        }),
      className,
    )}
  ></span>
  {#if error}
    <span
      role="alert"
      class={css({
        position: "absolute",
        left: "0",
        top: "100%",
        zIndex: "5",
        mt: "10px",
        px: "10px",
        py: "4px",
        rounded: "8px",
        borderWidth: "1px",
        borderColor: "red.200",
        bg: "red.50",
        color: "red.700",
        textStyle: "type.small",
        fontWeight: "500",
        _dark: { borderColor: "red.900", bg: "red.950", color: "red.300" },
      })}
    >
      {error}
    </span>
  {/if}
</span>
