<script lang="ts">
  import { onMount } from "svelte";
  import { telemetry } from "#lib/telemetry/index.ts";
  import { morph } from "#lib/stores/morph.svelte.ts";
  import { resolveAccent, readableInk } from "#lib/project-display.ts";
  import BackLink from "#lib/components/project/BackLink.svelte";
  import ProjectHeader from "#lib/components/project/ProjectHeader.svelte";
  import ProjectCoverBand from "#lib/components/project/ProjectCoverBand.svelte";
  import MediaStrip from "#lib/components/project/MediaStrip.svelte";
  import ProjectToc from "#lib/components/project/ProjectToc.svelte";
  import ProjectTocOverlay from "#lib/components/project/ProjectTocOverlay.svelte";
  import ProjectMobileBar from "#lib/components/project/ProjectMobileBar.svelte";
  import { createTocSpy } from "#lib/components/project/toc-spy.svelte.ts";
  import { lazyModule } from "#lib/edit/lazy.svelte.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import RelatedProjects from "#lib/components/project/RelatedProjects.svelte";
  import { detailsMotion } from "#lib/components/project/details-motion.ts";
  import { projectJsonLdScript } from "#lib/structured-data.ts";
  import type { PageData } from "./$types";
  import type { ApiRelatedProject } from "#lib/bindings/index.ts";
  import { css, cx } from "#styled-system/css";
  import { prose } from "#styled-system/recipes";

  let { data }: { data: PageData } = $props();
  const project = $derived(data.project);

  // SoftwareSourceCode + BreadcrumbList structured data. Origin comes from the
  // canonical metadata.url, matching the homepage's Person/WebSite pattern.
  const jsonLd = $derived(
    projectJsonLdScript(project, new URL(data.metadata.url).origin),
  );

  // Author-set accent flows to descendants via the --accent CSS var (set below);
  // --accent-ink is the legible text color for solid-accent fills.
  const accent = $derived(resolveAccent(project.accentColor));
  const accentInk = $derived(readableInk(accent));

  const repoUrl = $derived(
    project.githubRepo && !project.private
      ? `https://github.com/${project.githubRepo}`
      : null,
  );
  const hasToc = $derived(data.toc.length > 1);
  const edit = lazyModule(
    () => import("#lib/components/edit/project.ts"),
    () => data.user !== null,
  );
  // Non-null only while the owner has editing on and its code has arrived.
  const tools = $derived(data.user && editing.on ? edit.current : null);
  // The body editor is the one heavy part (TipTap), so it loads only once editing is on.
  const bodyEdit = lazyModule(
    () => import("#lib/components/edit/body.ts"),
    () => data.user !== null && editing.on,
  );
  const bodyTools = $derived(tools ? bodyEdit.current : null);
  const hasBody = $derived(!!data.html || !!tools);
  // Media the post already shows in a figure is not repeated in the strip.
  const stripMedia = $derived(
    project.media.filter((m) => !data.inlineMediaIds.includes(m.id)),
  );

  // Single scroll-spy drives the active heading for both the desktop rail and
  // the mobile sheet (see toc-spy.svelte.ts).
  const tocSpy = createTocSpy(() => data.toc);

  let tocOpen = $state(false);
  let endMarker = $state<HTMLElement | null>(null);
  let atEnd = $state(false);

  // The mobile bar steps aside once the end of the page is on screen.
  $effect(() => {
    const el = endMarker;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      atEnd = entry.isIntersecting;
    });
    io.observe(el);
    return () => io.disconnect();
  });

  // Mark this project as the morph target so back-navigation reverses into its card.
  $effect(() => {
    morph.slug = project.slug;
  });

  // Honor a #heading fragment on initial load. SvelteKit's own fragment scroll
  // is unreliable here: the body is wrapped by OverlayScrollbars, so scroll the
  // target into view ourselves once the prose is in the DOM. scroll-margin-top on
  // the heading keeps it clear of the viewport top.
  onMount(() => {
    const hash = location.hash.slice(1);
    if (!hash) return;
    requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash))?.scrollIntoView();
    });
  });

  function trackLink(url: string) {
    telemetry.trackExternalLink(url, "project");
  }
  function openRelated(r: ApiRelatedProject) {
    telemetry.track({
      name: "project_interaction",
      properties: {
        action: "detail_view",
        projectSlug: r.slug,
        projectName: r.name,
      },
    });
  }

  // The rail only exists when there is a table of contents; without one the
  // prose column sits flush with the title.
  const bodyGrid = css({
    display: "grid",
    alignItems: "start",
    mt: { base: "24px", md: "56px" },
  });
  const bodyGridWithRail = css({
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      md: "176px minmax(0, 1fr)",
      lg: "200px minmax(0, 680px)",
    },
    columnGap: { md: "48px", lg: "64px" },
  });
  const bodyGridSolo = css({ gridTemplateColumns: "minmax(0, 680px)" });
</script>

<svelte:head>
  <!-- JSON-LD requires raw injection; payload is admin-sourced and <-escaped -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html jsonLd}
</svelte:head>

{#snippet titleEdit()}
  {#if tools}
    {@const ProjectTitleField = tools.ProjectTitleField}
    <ProjectTitleField {project} />
  {/if}
{/snippet}

{#snippet ledeEdit()}
  {#if tools}
    {@const ProjectLedeField = tools.ProjectLedeField}
    <ProjectLedeField {project} />
  {/if}
{/snippet}

<main
  class={cx(
    "page-main",
    css({
      overflowX: "clip",
      fontFamily: "schibsted",
      pb: { base: "48px", md: "72px" },
    }),
  )}
>
  <div
    class={css({
      w: "full",
      maxW: "1088px",
      mx: "auto",
      px: { base: "20px", md: "24px" },
    })}
    style="--accent: {accent}; --accent-ink: {accentInk}"
  >
    <BackLink />

    <ProjectHeader
      {project}
      {repoUrl}
      onLink={trackLink}
      titleEdit={tools ? titleEdit : undefined}
      ledeEdit={tools ? ledeEdit : undefined}
    />

    <ProjectCoverBand {project} />

    {#if stripMedia.length > 0}
      <MediaStrip media={stripMedia} />
    {/if}

    {#if hasBody}
      <div class={cx(bodyGrid, hasToc ? bodyGridWithRail : bodyGridSolo)}>
        {#if hasToc}
          <ProjectToc toc={data.toc} activeId={tocSpy.activeId} />
        {/if}

        <div class={css({ minW: "0" })}>
          {#if bodyTools}
            {@const ProjectBodyEditor = bodyTools.ProjectBodyEditor}
            {#key project.id}
              <ProjectBodyEditor {project} html={data.html} />
            {/key}
          {:else if data.html}
            <div {@attach detailsMotion} class={cx("project-detail", prose())}>
              <!-- eslint-disable-next-line svelte/no-at-html-tags -- server-rendered, sanitized TipTap output -->
              {@html data.html}
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if project.related.length > 0}
      <RelatedProjects related={project.related} onOpen={openRelated} />
    {/if}

    <div
      bind:this={endMarker}
      aria-hidden="true"
      class={css({ h: "1px" })}
    ></div>

    {#if hasToc}
      <ProjectTocOverlay
        toc={data.toc}
        activeId={tocSpy.activeId}
        bind:open={tocOpen}
      />
    {/if}
    {#if tools}
      {@const ProjectEditSession = tools.ProjectEditSession}
      {#key project.id}
        <ProjectEditSession {project} />
      {/key}
    {:else if hasToc || repoUrl || project.demoUrl}
      <ProjectMobileBar
        {hasToc}
        {repoUrl}
        demoUrl={project.demoUrl}
        hidden={atEnd}
        onContents={() => (tocOpen = true)}
        onLink={trackLink}
      />
    {/if}
  </div>
</main>

<style>
  /* Code block: dark in both themes, bordered wrapper plus an optional language
     header. Shiki paints the body; its own canvas is neutralized so the wrapper
     owns the chrome, and the dark token palette is always the one shown. */
  :global(.project-detail .rd-codeblock) {
    border: 1px solid var(--colors-zinc-900);
    border-radius: 8px;
    overflow: hidden;
    background: var(--colors-zinc-900);
  }
  :global(.dark .project-detail .rd-codeblock) {
    border-color: var(--colors-zinc-800);
    background: var(--colors-zinc-950);
  }
  :global(.project-detail .rd-codeblock-head) {
    font-size: 10.5px;
    font-family: "Geist Mono", ui-monospace, monospace;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--colors-zinc-400);
    padding: 8px 14px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.04);
  }
  :global(.project-detail .rd-codeblock .shiki) {
    margin: 0;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.5;
    font-family: "Geist Mono", ui-monospace, monospace;
    overflow-x: auto;
    background: transparent !important;
    scrollbar-width: thin;
    scrollbar-color: var(--colors-zinc-600) transparent;
  }
  :global(.project-detail .rd-codeblock .shiki code) {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    color: inherit;
    white-space: pre;
  }
  :global(.project-detail .rd-codeblock .shiki::-webkit-scrollbar) {
    height: 0.5rem;
  }
  :global(.project-detail .rd-codeblock .shiki::-webkit-scrollbar-thumb) {
    background-color: var(--colors-zinc-600);
    border-radius: 0.25rem;
  }
  :global(.project-detail .rd-codeblock .shiki),
  :global(.project-detail .rd-codeblock .shiki span) {
    color: var(--shiki-dark, var(--colors-zinc-200)) !important;
  }

  /* Inline code highlighting. The prose `code` rule already supplies the box;
     these only colorize the tokens. Lang-mode (Shiki structure:"inline") emits
     classless <span style="color;--shiki-dark"> runs, so dark mode swaps to the
     --shiki-dark value — scoped to :not([class]) so it never touches the token
     spans below. The inline light color outranks the rule, hence !important. */
  :global(.dark .project-detail .rd-inline-code span:not([class])) {
    color: var(--shiki-dark) !important;
  }

  /* Token-mode: a single author-declared kind. Colors track the github-light /
     github-dark palette so `{:.fn}` matches what `{:lang}` would paint. */
  :global(.project-detail .rd-inline-code .tk-keyword) {
    color: #cf222e;
  }
  :global(.project-detail .rd-inline-code .tk-fn) {
    color: #8250df;
  }
  :global(.project-detail .rd-inline-code .tk-type) {
    color: #953800;
  }
  :global(.project-detail .rd-inline-code .tk-string) {
    color: #0a3069;
  }
  :global(.project-detail .rd-inline-code .tk-number),
  :global(.project-detail .rd-inline-code .tk-const),
  :global(.project-detail .rd-inline-code .tk-flag) {
    color: #0550ae;
  }
  :global(.project-detail .rd-inline-code .tk-var) {
    color: #1f2328;
  }
  :global(.project-detail .rd-inline-code .tk-comment) {
    color: #6e7781;
  }
  :global(.dark .project-detail .rd-inline-code .tk-keyword) {
    color: #ff7b72;
  }
  :global(.dark .project-detail .rd-inline-code .tk-fn) {
    color: #d2a8ff;
  }
  :global(.dark .project-detail .rd-inline-code .tk-type) {
    color: #ffa657;
  }
  :global(.dark .project-detail .rd-inline-code .tk-string) {
    color: #a5d6ff;
  }
  :global(.dark .project-detail .rd-inline-code .tk-number),
  :global(.dark .project-detail .rd-inline-code .tk-const),
  :global(.dark .project-detail .rd-inline-code .tk-flag) {
    color: #79c0ff;
  }
  :global(.dark .project-detail .rd-inline-code .tk-var) {
    color: #e6edf3;
  }
  :global(.dark .project-detail .rd-inline-code .tk-comment) {
    color: #8b949e;
  }
</style>
