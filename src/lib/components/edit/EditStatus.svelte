<script lang="ts">
  import { css } from "#styled-system/css";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import IconLoader from "~icons/lucide/loader-circle";
  import IconCheck from "~icons/lucide/check";
  import IconError from "~icons/lucide/circle-x";

  const status = $derived(editing.status);
</script>

<span
  role="status"
  aria-live="polite"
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
      class={css({
        srOnly: true,
        md: { srOnly: false },
        maxW: "240px",
        overflow: "hidden",
        textOverflow: "ellipsis",
      })}
    >
      {status.message}
    </span>
  {/if}
</span>
