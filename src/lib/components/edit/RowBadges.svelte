<script lang="ts">
  import { css } from "#styled-system/css";
  import type { ApiAdminProject } from "#lib/bindings/index.ts";
  import IconLock from "~icons/lucide/lock";
  import IconEyeOff from "~icons/lucide/eye-off";

  interface Props {
    project: Pick<ApiAdminProject, "private" | "hidden">;
  }

  let { project }: Props = $props();

  const badge = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    flexShrink: "0",
    textStyle: "type.small",
    fontWeight: "400",
    letterSpacing: "0",
    color: "text.secondary",
  });
  const icon = css({ w: "13px", h: "13px" });
</script>

{#if project.private}
  <span class={badge}>
    <IconLock aria-hidden="true" class={icon} />
    Private
  </span>
{/if}
{#if project.hidden}
  <span class={badge}>
    <IconEyeOff aria-hidden="true" class={icon} />
    Hidden
  </span>
{/if}
