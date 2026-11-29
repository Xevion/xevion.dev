<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";

  interface Props {
    label: string;
    description?: string;
    /** Only the switch is drawn; the label stays as its accessible name. */
    compact?: boolean;
    checked: boolean;
    onchange: (checked: boolean) => boolean | void | Promise<boolean | void>;
  }

  let {
    label,
    description,
    compact = false,
    checked,
    onchange,
  }: Props = $props();

  let shown = $state<boolean | null>(null);
  const current = $derived(shown ?? checked);

  $effect(() => {
    void checked;
    shown = null;
  });

  async function toggle() {
    const next = !current;
    shown = next;
    const result = await onchange(next);
    if (result === false) shown = null;
  }
</script>

<button
  type="button"
  role="switch"
  aria-checked={current}
  onclick={() => void toggle()}
  class={cx(
    focusRing,
    css({
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      w: compact ? "auto" : "full",
      minH: "44px",
      textAlign: "left",
      fontFamily: "schibsted",
      cursor: "pointer",
      rounded: "8px",
    }),
  )}
>
  <span
    class={css({
      display: "flex",
      flexDirection: "column",
      srOnly: compact,
    })}
  >
    <span
      class={css({
        textStyle: "type.ui",
        fontWeight: "500",
        color: "text.primary",
      })}>{label}</span
    >
    {#if description}
      <span class={css({ textStyle: "type.small", color: "text.tertiary" })}
        >{description}</span
      >
    {/if}
  </span>
  <span
    aria-hidden="true"
    class={cx(
      css({
        position: "relative",
        flexShrink: "0",
        w: "46px",
        h: "28px",
        rounded: "full",
        bg: "zinc.300",
        transition: "background-color {durations.fast} {easings.standard}",
        _motionReduce: { transition: "none", _after: { transition: "none" } },
        _dark: { bg: "zinc.600" },
        _after: {
          content: '""',
          position: "absolute",
          top: "3px",
          left: "3px",
          w: "22px",
          h: "22px",
          rounded: "full",
          bg: "white",
          boxShadow: "0 1px 3px rgba(24,24,27,.3)",
          transition: "transform {durations.fast} {easings.standard}",
        },
      }),
      current &&
        css({
          bg: "emerald.500",
          _dark: { bg: "emerald.500" },
          _after: { transform: "translateX(18px)" },
        }),
    )}
  ></span>
</button>
