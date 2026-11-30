<script lang="ts">
  import { beforeNavigate } from "$app/navigation";
  import { css, cx } from "#styled-system/css";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import {
    dimWhenDisabled,
    primaryButton,
    unsavedDot,
    unsavedLabel,
  } from "#lib/components/edit/styles.ts";
  import { chrome } from "#lib/edit/content/chrome.svelte.ts";
  import { openDrawer } from "#lib/edit/drawer.ts";
  import { projectDraft } from "#lib/edit/project-draft.svelte.ts";
  import { navigationGuard } from "#lib/edit/project-write.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";

  interface Props {
    project: ApiProjectDetail;
  }

  let { project }: Props = $props();

  const FALLBACK_BAR = 84;

  // Leaving the page hands this component the next route's data (no project)
  // before it unmounts, so every read tolerates a missing project.
  const dirty = $derived(project ? projectDraft.isDirty(project) : false);

  // The header outlives this page, so the bar reads the last project this page
  // held rather than the live prop. The bar and the draft are tied to the
  // project's id: a save that reloads the same project must not reset them.
  let latest: ApiProjectDetail | undefined;
  $effect.pre(() => {
    if (project) latest = project;
  });
  const id = $derived(project?.id);

  $effect(() => {
    if (!id) return;
    editing.bar = {
      get dirty() {
        return latest ? projectDraft.isDirty(latest) : false;
      },
      get saving() {
        return projectDraft.saving;
      },
      save: () => latest && void projectDraft.save(latest),
      discard: () => projectDraft.discard(),
    };
    return () => {
      editing.bar = null;
      editing.report(null);
      projectDraft.reset();
    };
  });

  $effect(() => () => {
    chrome.bottomBar = 0;
  });

  beforeNavigate(({ cancel, type, shallow }) => {
    if (type === "leave" || shallow || !dirty || navigationGuard.suppressed)
      return;
    if (!confirm("Discard unsaved changes?")) cancel();
  });

  function onbeforeunload(event: BeforeUnloadEvent) {
    if (dirty) event.preventDefault();
  }
</script>

<svelte:window {onbeforeunload} />

<div
  aria-hidden="true"
  style:height="{(chrome.bottomBar || FALLBACK_BAR) + chrome.toolbar}px"
  class={css({ md: { display: "none" } })}
></div>

<div
  bind:offsetHeight={chrome.bottomBar}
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
  <button
    type="button"
    disabled={!dirty || projectDraft.saving}
    onclick={() => projectDraft.discard()}
    class={cx(focusRing, ghostButton, dimWhenDisabled)}
  >
    Discard
  </button>
  <button
    type="button"
    onclick={() => openDrawer({ kind: "project" })}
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
    )}>Settings</button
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
