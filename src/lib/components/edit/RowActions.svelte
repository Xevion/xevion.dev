<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { getLogger } from "@logtape/logtape";
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { syncAdminProject } from "#lib/api.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import type { ApiAdminProject } from "#lib/bindings/index.ts";
  import IconSync from "~icons/lucide/refresh-cw";

  const logger = getLogger(["edit", "home", "RowActions"]);

  interface Props {
    project: Pick<ApiAdminProject, "id" | "slug" | "name" | "githubRepo">;
  }

  let { project }: Props = $props();

  let syncing = $state(false);

  async function sync() {
    if (syncing) return;
    syncing = true;
    editing.report({ kind: "saving", message: `Syncing ${project.name}` });
    const result = await syncAdminProject(project.id);
    if (result.isErr()) {
      logger.warn("Project sync failed", {
        projectId: project.id,
        error: result.error,
      });
      editing.report({ kind: "error", message: result.error.message });
    } else {
      await refreshAll();
      editing.report({ kind: "saved", message: `Synced ${project.name}` });
    }
    syncing = false;
  }

  const small = css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    h: "32px",
    rounded: "8px",
    borderWidth: "1px",
    borderColor: "border",
    bg: "surface",
    color: "text.primary",
    fontFamily: "schibsted",
    textStyle: "type.small",
    fontWeight: "500",
    textDecoration: "none",
    cursor: "pointer",
    transition: "background-color {durations.fast} {easings.standard}",
    _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
    _disabled: { opacity: "0.6", cursor: "default" },
    _motionReduce: { transition: "none" },
  });
</script>

<div
  class={css({
    position: "absolute",
    top: "0",
    right: "0",
    display: "none",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "4px",
    w: "96px",
    h: "72px",
    bg: "bg.secondary",
    opacity: "0",
    pointerEvents: "none",
    transition: "opacity {durations.fast} {easings.standard}",
    _motionReduce: { transition: "none" },
    _dark: { bg: "zinc.900" },
    "li:hover > &": { opacity: "1", pointerEvents: "auto" },
    "li:focus-within > &": { opacity: "1", pointerEvents: "auto" },
    md: { display: "flex" },
  })}
>
  <a
    href="/projects/{project.slug}"
    aria-label="Edit {project.name}"
    class={cx(focusRing, small, css({ px: "12px" }))}>Edit</a
  >
  {#if project.githubRepo}
    <button
      type="button"
      disabled={syncing}
      aria-label="Sync {project.name} from GitHub"
      onclick={sync}
      class={cx(focusRing, small, css({ w: "32px" }))}
    >
      <IconSync
        aria-hidden="true"
        class={cx(
          css({ w: "14px", h: "14px" }),
          syncing &&
            css({ animation: "spin", _motionReduce: { animation: "none" } }),
        )}
      />
    </button>
  {/if}
</div>
