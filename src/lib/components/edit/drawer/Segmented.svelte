<script lang="ts" generics="T extends string">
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

  let shown = $state<T | null>(null);
  const current = $derived(shown ?? value);

  $effect(() => {
    void value;
    shown = null;
  });

  async function pick(next: T) {
    if (next === current) return;
    shown = next;
    const result = await onchange(next);
    if (result === false) shown = null;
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
    void pick(next.value);
    (event.currentTarget as HTMLElement)
      .querySelector<HTMLElement>(`[data-value="${next.value}"]`)
      ?.focus();
  }
</script>

<div
  role="radiogroup"
  aria-label={label}
  tabindex="-1"
  {onkeydown}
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
      onclick={() => void pick(option.value)}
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
