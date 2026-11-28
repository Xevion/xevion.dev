<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import CoverPattern from "#lib/components/home/CoverPattern.svelte";
  import { coverImage, formatActivity } from "#lib/components/home/catalog.ts";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { morph } from "#lib/stores/morph.svelte.ts";
  import { resolveAccent } from "#lib/project-display.ts";
  import { navigateToProject } from "#lib/project-nav.ts";
  import type { ApiAdminProject } from "#lib/bindings/index.ts";

  interface Props {
    project: ApiAdminProject;
    /** Server-seeded clock so the date matches across SSR and hydration. */
    now: number;
    /** Fades the card while a filter excludes it; it stays a working link. */
    dimmed?: boolean;
    class?: string;
  }

  let { project, now, dimmed = false, class: className }: Props = $props();

  const accent = $derived(resolveAccent(project.accentColor));
  const image = $derived(coverImage(project.media, "medium"));
  const active = $derived(morph.slug === project.slug);
</script>

<a
  href="/projects/{project.slug}"
  data-slug={project.slug}
  onclick={() => navigateToProject(project)}
  style="--accent: {accent}"
  class={cx(
    focusRing,
    css({
      display: "flex",
      flexDirection: "column",
      minW: "0",
      rounded: "12px",
      borderWidth: "1px",
      borderColor: "border",
      bg: "surface",
      overflow: "hidden",
      cursor: "pointer",
      textDecoration: "none",
      transition:
        "border-color {durations.fast} {easings.standard}, opacity {durations.base} {easings.standard}, transform {durations.fast} {easings.standard}",
      _hover: {
        borderColor: "zinc.300",
        _dark: { borderColor: "zinc.600" },
        "& img": { transform: "scale(1.02)" },
      },
      _active: { transform: "scale(.99)" },
      "& img": {
        transition: "transform {durations.base} {easings.standard}",
      },
      _motionReduce: {
        transition: "none",
        _active: { transform: "none" },
        "& img": { transition: "none" },
        _hover: { "& img": { transform: "none" } },
      },
    }),
    dimmed && css({ opacity: "0.35" }),
    className,
  )}
>
  <div
    class={css({
      position: "relative",
      overflow: "hidden",
      aspectRatio: "16 / 10",
      bg: "surface.secondary",
      borderBottomWidth: "1px",
      borderColor: "border.hairline",
      md: { aspectRatio: "16 / 9" },
    })}
    style={active ? "view-transition-name: project-cover" : undefined}
  >
    {#if image}
      <img
        src={image.url}
        width={image.width}
        height={image.height}
        alt=""
        decoding="async"
        class={css({
          position: "absolute",
          inset: "0",
          w: "full",
          h: "full",
          objectFit: "cover",
          display: "block",
        })}
      />
    {:else}
      <CoverPattern variant="card" monogram={project.name[0]?.toLowerCase()} />
    {/if}
  </div>

  <div
    class={css({
      p: "14px 16px 16px",
      md: { p: "18px 20px 20px" },
    })}
  >
    <div
      class={css({
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: "10px",
        md: { gap: "12px" },
      })}
    >
      <h3
        class={css({
          textStyle: "type.title",
          color: "text.primary",
          minW: "0",
          overflowWrap: "anywhere",
        })}
        style={active ? "view-transition-name: project-title" : undefined}
      >
        {project.name}
      </h3>
      <span
        class={css({
          textStyle: "type.small",
          color: "text.tertiary",
          flexShrink: "0",
          fontVariantNumeric: "tabular-nums",
        })}
      >
        {formatActivity(project.lastActivity, now)}
      </span>
    </div>
    <p
      class={css({
        mt: "6px",
        textStyle: "type.ui",
        color: "text.secondary",
        lineClamp: "2",
        overflowWrap: "anywhere",
      })}
    >
      {project.shortDescription}
    </p>
  </div>
</a>
