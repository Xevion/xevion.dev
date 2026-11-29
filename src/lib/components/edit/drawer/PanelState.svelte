<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing, outlineButton } from "#lib/components/home/styles.ts";

  interface Props {
    kind: "loading" | "error" | "empty";
    message?: string;
    onretry?: () => void;
  }

  let { kind, message, onretry }: Props = $props();

  const bar = css({
    h: "52px",
    rounded: "8px",
    bg: "bg.secondary",
    animation: "pulse",
    _motionReduce: { animation: "none" },
    _dark: { bg: "zinc.800" },
  });
</script>

{#if kind === "loading"}
  <div
    role="status"
    aria-label="Loading"
    class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
  >
    <span class={bar}></span>
    <span class={cx(bar, css({ opacity: "0.7" }))}></span>
    <span class={cx(bar, css({ opacity: "0.45" }))}></span>
  </div>
{:else}
  <div
    role={kind === "error" ? "alert" : "status"}
    class={css({
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "12px",
      py: "40px",
      textAlign: "center",
      textStyle: "type.ui",
      color: "text.tertiary",
    })}
  >
    <p>
      {message ??
        (kind === "error" ? "Something went wrong." : "Nothing here.")}
    </p>
    {#if kind === "error" && onretry}
      <button
        type="button"
        onclick={onretry}
        class={cx(focusRing, outlineButton)}
      >
        Try again
      </button>
    {/if}
  </div>
{/if}
