<script lang="ts">
  import { beforeNavigate } from "$app/navigation";
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import {
    primaryButton,
    unsavedDot,
    unsavedLabel,
  } from "#lib/components/edit/styles.ts";
  import { projectDraft } from "#lib/edit/project-draft.svelte.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";

  interface Props {
    project: ApiProjectDetail;
  }

  let { project }: Props = $props();

  const dirty = $derived(projectDraft.isDirty(project));
  const settingsHref = $derived(`/admin/projects/${project.id}`);

  $effect(() => {
    editing.bar = {
      get dirty() {
        return dirty;
      },
      get saving() {
        return projectDraft.saving;
      },
      get settingsHref() {
        return settingsHref;
      },
      save: () => void projectDraft.save(project),
      discard: () => projectDraft.reset(),
    };
    return () => {
      editing.bar = null;
      projectDraft.reset();
    };
  });

  beforeNavigate(({ cancel, type }) => {
    if (type === "leave" || !dirty) return;
    if (!confirm("Discard unsaved changes?")) cancel();
  });

  function onbeforeunload(event: BeforeUnloadEvent) {
    if (dirty) event.preventDefault();
  }
</script>

<svelte:window {onbeforeunload} />

<div
  aria-hidden="true"
  class={css({ h: "84px", md: { display: "none" } })}
></div>

<div
  class={css({
    position: "fixed",
    left: "0",
    right: "0",
    bottom: "0",
    zIndex: "40",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    px: "12px",
    pt: "12px",
    pb: "calc(16px + env(safe-area-inset-bottom))",
    borderTopWidth: "1px",
    borderColor: "border",
    bg: "bg.primary",
    md: { display: "none" },
  })}
>
  <span class={cx(unsavedLabel, css({ mr: "auto" }))}>
    {#if dirty}
      <span aria-hidden="true" class={unsavedDot}></span>
      Unsaved
    {/if}
  </span>
  <a
    href={settingsHref}
    class={cx(
      focusRing,
      css({
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        h: "44px",
        px: "16px",
        rounded: "12px",
        borderWidth: "1px",
        borderColor: "border",
        bg: "surface",
        color: "text.primary",
        fontFamily: "schibsted",
        textStyle: "type.ui",
        fontWeight: "500",
        textDecoration: "none",
        cursor: "pointer",
      }),
    )}>Settings</a
  >
  <button
    type="button"
    disabled={!dirty || projectDraft.saving}
    onclick={() => void projectDraft.save(project)}
    class={cx(focusRing, primaryButton)}
  >
    {projectDraft.saving ? "Saving" : "Save"}
  </button>
</div>
