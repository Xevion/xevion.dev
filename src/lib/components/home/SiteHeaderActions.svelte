<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import AdminButton from "#lib/components/AdminButton.svelte";
  import ThemeToggle from "#lib/components/ThemeToggle.svelte";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";

  interface Props {
    hasResume: boolean;
  }

  let { hasResume }: Props = $props();
</script>

<div
  class={css({
    position: "fixed",
    top: "6px",
    right: "8px",
    zIndex: 50,
    display: "flex",
    alignItems: "center",
    gap: "4px",
    rounded: "12px",
    bg: "bg.primary/80",
    backdropFilter: "blur(8px)",
    md: {
      top: "16px",
      right: "max(8px, calc(50vw - 520px))",
      rounded: "8px",
    },
  })}
  style="view-transition-name: theme-toggle"
>
  <AdminButton />
  {#if hasResume}
    <a href="/resume" class={cx(focusRing, ghostButton)}>Resume</a>
  {/if}
  <ThemeToggle ghost />
</div>
