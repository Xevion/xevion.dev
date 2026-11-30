<script lang="ts" generics="T extends string">
  import { onDestroy } from "svelte";
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";

  interface Props {
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    /** Resolves false when the change was rejected, which restores the shown value. */
    onchange: (value: T) => boolean | void | Promise<boolean | void>;
  }

  let { label, options, value, onchange }: Props = $props();

  const SETTLE_MS = 500;

  let shown = $state<T | null>(null);
  const current = $derived(shown ?? value);

  let pending: T | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    void value;
    if (pending === null) shown = null;
  });

  async function flush() {
    clearTimeout(timer);
    if (pending === null) return;
    const next = pending;
    pending = null;
    const result = await onchange(next);
    if (result === false) shown = null;
  }

  onDestroy(() => void flush());

  // Arrowing selects without sending: the request goes once the choice settles or focus leaves.
  function pick(next: T, immediate: boolean) {
    if (next === current) {
      if (immediate) void flush();
      return;
    }
    shown = next;
    clearTimeout(timer);
    if (next === value) {
      pending = null;
      return;
    }
    pending = next;
    if (immediate) void flush();
    else timer = setTimeout(() => void flush(), SETTLE_MS);
  }

  function onkeydown(event: KeyboardEvent) {
    const at = options.findIndex((o) => o.value === current);
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = options[(at + step + options.length) % options.length]!;
    pick(next.value, false);
    (event.currentTarget as HTMLElement)
      .querySelector<HTMLElement>(`[data-value="${next.value}"]`)
      ?.focus();
  }

  function onfocusout(event: FocusEvent & { currentTarget: HTMLElement }) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null))
      void flush();
  }
</script>

<div
  role="radiogroup"
  aria-label={label}
  tabindex="-1"
  {onkeydown}
  {onfocusout}
  style:grid-template-columns="repeat({options.length}, minmax(0, 1fr))"
  class={css({
    display: "grid",
    p: "3px",
    rounded: "12px",
    bg: "bg.secondary",
    _dark: { bg: "zinc.800" },
    md: { rounded: "8px" },
  })}
>
  {#each options as option (option.value)}
    {@const on = option.value === current}
    <button
      type="button"
      role="radio"
      aria-checked={on}
      tabindex={on ? 0 : -1}
      data-value={option.value}
      onclick={() => pick(option.value, true)}
      class={cx(
        focusRing,
        css({
          h: "44px",
          rounded: "10px",
          color: "text.secondary",
          fontFamily: "schibsted",
          textStyle: "type.ui",
          fontWeight: "500",
          cursor: "pointer",
          transition:
            "background-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}",
          _motionReduce: { transition: "none" },
          md: { h: "34px", rounded: "6px" },
        }),
        on &&
          css({
            bg: "surface",
            color: "text.primary",
            fontWeight: "600",
            boxShadow: "0 1px 2px rgba(24,24,27,.12)",
            _dark: { bg: "zinc.600", boxShadow: "none" },
          }),
      )}
    >
      {option.label}
    </button>
  {/each}
</div>
