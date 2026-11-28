<script lang="ts">
  import type { Snippet } from "svelte";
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
    /** Tag names shown in the stack column, already ranked and capped. */
    stack: string[];
    /** Server-seeded clock so the date matches across SSR and hydration. */
    now: number;
    /** Markers shown after the name. */
    badge?: Snippet<[ApiAdminProject]>;
  }

  let { project, stack, now, badge }: Props = $props();

  const accent = $derived(resolveAccent(project.accentColor));
  const image = $derived(coverImage(project.media, "thumb"));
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
      display: "grid",
      gridTemplateColumns: "48px minmax(0, 1fr) auto",
      gridTemplateAreas: '"thumb title date" "thumb desc desc"',
      columnGap: "14px",
      rowGap: "3px",
      alignItems: "start",
      py: "14px",
      color: "text.primary",
      cursor: "pointer",
      textDecoration: "none",
      transition: "background-color {durations.fast} {easings.standard}",
      _active: { bg: "bg.secondary", _dark: { bg: "zinc.900" } },
      _motionReduce: { transition: "none" },
      md: {
        gridTemplateColumns: "44px minmax(0, 1fr) 180px 96px",
        gridTemplateAreas: '"thumb title stack date" "thumb desc stack date"',
        columnGap: "20px",
        rowGap: "2px",
        alignContent: "center",
        alignItems: "center",
        h: "72px",
        py: "0",
        px: "12px",
        mx: "-12px",
        rounded: "12px",
        _hover: { bg: "bg.secondary", _dark: { bg: "zinc.900" } },
      },
    }),
  )}
>
  <span
    class={css({
      gridArea: "thumb",
      alignSelf: "start",
      position: "relative",
      w: "48px",
      h: "48px",
      rounded: "8px",
      overflow: "hidden",
      bg: "surface.secondary",
      borderWidth: "1px",
      borderColor: "border.hairline",
      md: { w: "44px", h: "44px", alignSelf: "center" },
    })}
    style={active ? "view-transition-name: project-cover" : undefined}
  >
    <CoverPattern variant="thumb" />
    {#if image}
      <img
        src={image.url}
        width={image.width}
        height={image.height}
        alt=""
        loading="lazy"
        decoding="async"
        class={css({
          position: "absolute",
          inset: "0",
          w: "full",
          h: "full",
          objectFit: "cover",
          objectPosition: "top left",
          display: "block",
        })}
      />
    {/if}
  </span>

  <span
    class={css({
      gridArea: "title",
      alignSelf: "baseline",
      minW: "0",
      textStyle: "type.title",
      color: "text.primary",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      md: { alignSelf: "end" },
    })}
    style={active ? "view-transition-name: project-title" : undefined}
  >
    {#if badge}
      <span
        class={css({
          display: "flex",
          alignItems: "baseline",
          gap: "8px",
          minW: "0",
        })}
      >
        <span
          class={css({
            minW: "0",
            overflow: "hidden",
            textOverflow: "ellipsis",
          })}>{project.name}</span
        >
        {@render badge(project)}
      </span>
    {:else}
      {project.name}
    {/if}
  </span>

  <span
    class={css({
      gridArea: "desc",
      minW: "0",
      textStyle: "type.ui",
      color: "text.secondary",
      lineClamp: "2",
      overflowWrap: "anywhere",
      md: { lineClamp: "1", alignSelf: "start" },
    })}
  >
    {project.shortDescription}
  </span>

  <span
    class={css({
      gridArea: "stack",
      display: "none",
      minW: "0",
      textStyle: "type.ui",
      color: "text.secondary",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      md: { display: "block" },
    })}
    title={stack.join(" · ")}
  >
    {stack.join(" · ")}
  </span>

  <span
    class={css({
      gridArea: "date",
      justifySelf: "end",
      alignSelf: "baseline",
      whiteSpace: "nowrap",
      textStyle: "type.small",
      color: "text.tertiary",
      fontVariantNumeric: "tabular-nums",
      md: { alignSelf: "center" },
    })}
  >
    {formatActivity(project.lastActivity, now)}
  </span>
</a>
