<script lang="ts">
  import { page } from "$app/state";
  import { css, cx } from "#styled-system/css";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import IconLoader from "~icons/lucide/loader-circle";
  import IconCheck from "~icons/lucide/check";
  import IconError from "~icons/lucide/circle-x";

  interface Props {
    /** The drawer's own line is always shown; the header's goes quiet while a drawer covers it. */
    variant?: "header" | "drawer";
  }

  let { variant = "header" }: Props = $props();

  const status = $derived(editing.status);
  const live = $derived(variant === "drawer" || !page.state.drawer);
</script>

<span
  role={live ? "status" : undefined}
  aria-live={live ? "polite" : undefined}
  class={css({
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    px: "4px",
    textStyle: "type.small",
    fontWeight: "500",
    whiteSpace: "nowrap",
    color: "text.secondary",
  })}
>
  {#if status}
    {#if status.kind === "saving"}
      <IconLoader
        aria-hidden="true"
        class={css({
          w: "16px",
          h: "16px",
          flexShrink: "0",
          animation: "spin",
          _motionReduce: { animation: "none" },
        })}
      />
    {:else if status.kind === "saved"}
      <IconCheck
        aria-hidden="true"
        class={css({
          w: "16px",
          h: "16px",
          flexShrink: "0",
          color: "emerald.600",
          _dark: { color: "emerald.400" },
        })}
      />
    {:else}
      <IconError
        aria-hidden="true"
        class={css({
          w: "16px",
          h: "16px",
          flexShrink: "0",
          color: "red.600",
          _dark: { color: "red.400" },
        })}
      />
    {/if}
    <span
      class={cx(
        css({ maxW: "240px", overflow: "hidden", textOverflow: "ellipsis" }),
        variant === "header" && css({ srOnly: true, md: { srOnly: false } }),
      )}
    >
      {status.message}
    </span>
  {/if}
</span>
