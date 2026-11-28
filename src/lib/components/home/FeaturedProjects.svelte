<script lang="ts">
  import { css } from "#styled-system/css";
  import ProjectCard from "#lib/components/ProjectCard.svelte";
  import type { ApiAdminProject } from "#lib/bindings/index.ts";

  interface Props {
    projects: ApiAdminProject[];
    now: number;
    dimmedSlugs?: Set<string>;
  }

  let { projects, now, dimmedSlugs }: Props = $props();

  let scroller = $state<HTMLElement>();
  let active = $state(0);

  const dotClass = (on: boolean) =>
    css(
      {
        h: "6px",
        w: "6px",
        rounded: "3px",
        bg: "zinc.300",
        transition:
          "width {durations.base} {easings.standard}, background-color {durations.base} {easings.standard}",
        _motionReduce: { transition: "none" },
        _dark: { bg: "zinc.700" },
      },
      on && { w: "18px", bg: "text.primary", _dark: { bg: "text.primary" } },
    );

  function syncPager() {
    if (!scroller || projects.length < 2) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    if (max <= 0) return;
    active = Math.round((scroller.scrollLeft / max) * (projects.length - 1));
  }
</script>

<section
  aria-label="Featured projects"
  class={css({ mt: "40px", md: { mt: "72px" } })}
>
  <div
    bind:this={scroller}
    onscroll={syncPager}
    class={css({
      display: "flex",
      gap: "12px",
      px: "20px",
      overflowX: "auto",
      scrollSnapType: "x mandatory",
      scrollPaddingLeft: "20px",
      scrollbarWidth: "none",
      "&::-webkit-scrollbar": { display: "none" },
      md: {
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: "20px",
        px: "0",
        overflowX: "visible",
        scrollSnapType: "none",
      },
    })}
  >
    {#each projects as project (project.slug)}
      <ProjectCard
        {project}
        {now}
        dimmed={dimmedSlugs?.has(project.slug) ?? false}
        class={css({
          flex: "0 0 300px",
          scrollSnapAlign: "start",
          md: { flex: "initial" },
        })}
      />
    {/each}
  </div>

  {#if projects.length > 1}
    <div
      aria-hidden="true"
      class={css({
        display: "flex",
        justifyContent: "center",
        gap: "6px",
        mt: "14px",
        md: { display: "none" },
      })}
    >
      {#each projects as project, i (project.slug)}
        <span class={dotClass(i === active)}></span>
      {/each}
    </div>
  {/if}
</section>
