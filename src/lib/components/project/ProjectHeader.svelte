<script lang="ts">
  import type { Snippet } from "svelte";
  import { css, cx } from "#styled-system/css";
  import IconGithub from "~icons/simple-icons/github";
  import IconExternal from "~icons/lucide/arrow-up-right";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";
  import ClosedSourceCallout from "./ClosedSourceCallout.svelte";

  interface Props {
    project: ApiProjectDetail;
    /** GitHub URL, or null when the repo is private or absent. */
    repoUrl: string | null;
    onLink?: (url: string) => void;
    /** Replaces the title text with an editor. */
    titleEdit?: Snippet;
    /** Replaces the description text with an editor. */
    ledeEdit?: Snippet;
  }

  let { project, repoUrl, onLink, titleEdit, ledeEdit }: Props = $props();

  const tagNames = $derived(
    project.tags
      .slice(0, 4)
      .map((t) => t.name)
      .join(", "),
  );
  // Pinned to UTC so the server render and the hydrated page print the same day.
  const updated = $derived(
    new Date(project.lastActivity).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }),
  );

  const button = css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    h: "40px",
    px: "16px",
    rounded: "8px",
    borderWidth: "1px",
    textStyle: "type.ui",
    fontWeight: "500",
    whiteSpace: "nowrap",
    textDecoration: "none",
    cursor: "pointer",
    transition:
      "background-color {durations.fast} {easings.standard}, border-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
    _active: { transform: "scale(0.98)" },
    _motionReduce: { transition: "none", _active: { transform: "none" } },
  });
  const buttonPrimary = css({
    bg: "zinc.900",
    borderColor: "zinc.900",
    color: "white",
    fontWeight: "600",
    _hover: { bg: "zinc.700", borderColor: "zinc.700" },
    _dark: {
      bg: "zinc.100",
      borderColor: "zinc.100",
      color: "zinc.900",
      _hover: { bg: "white", borderColor: "white" },
    },
  });
  const buttonSecondary = css({
    bg: "surface",
    borderColor: "border",
    color: "text.primary",
    _hover: { bg: "surface.secondary" },
  });
</script>

<header>
  <h1
    class={css({ textStyle: "type.display", color: "text.primary" })}
    style="view-transition-name: project-title"
  >
    {#if titleEdit}
      {@render titleEdit()}
    {:else}
      {project.name}
    {/if}
  </h1>

  <p
    class={css({
      textStyle: "type.lede",
      color: "text.secondary",
      mt: { base: "12px", md: "16px" },
      maxW: "760px",
      textWrap: "balance",
    })}
  >
    {#if ledeEdit}
      {@render ledeEdit()}
    {:else}
      {project.shortDescription}
    {/if}
  </p>

  <div
    class={css({
      display: "flex",
      alignItems: { md: "center" },
      justifyContent: "space-between",
      gap: "24px",
      mt: { base: "16px", md: "28px" },
    })}
  >
    <div
      class={css({
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: { base: "4px 16px", md: "4px 24px" },
        textStyle: "type.ui",
        color: "text.secondary",
      })}
    >
      {#if project.projectType}
        <span class={css({ color: "text.primary" })}>{project.projectType}</span
        >
      {/if}
      {#if tagNames}
        <span class={css({ order: { base: "1", md: "0" } })}>{tagNames}</span>
      {/if}
      <span>Updated {updated}</span>
    </div>

    {#if repoUrl || project.demoUrl}
      <div
        class={css({
          display: { base: "none", md: "flex" },
          alignItems: "center",
          gap: "8px",
          flexShrink: "0",
        })}
      >
        {#if project.demoUrl}
          <a
            href={project.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            onclick={() => onLink?.(project.demoUrl!)}
            class={cx(button, repoUrl ? buttonSecondary : buttonPrimary)}
          >
            Live demo
            <IconExternal class={css({ w: "16px", h: "16px" })} />
          </a>
        {/if}
        {#if repoUrl}
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            onclick={() => onLink?.(repoUrl)}
            class={cx(button, buttonPrimary)}
          >
            <IconGithub class={css({ w: "16px", h: "16px" })} />
            View on GitHub
          </a>
        {/if}
      </div>
    {/if}
  </div>

  {#if project.private}
    <ClosedSourceCallout />
  {/if}
</header>
