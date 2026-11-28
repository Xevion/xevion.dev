<script lang="ts">
  import { page } from "$app/state";
  import { flip } from "svelte/animate";
  import { fade } from "svelte/transition";
  import ProjectRow from "#lib/components/ProjectRow.svelte";
  import ProjectFilter from "#lib/components/ProjectFilter.svelte";
  import DiscordProfileModal from "#lib/components/DiscordProfileModal.svelte";
  import FeaturedProjects from "#lib/components/home/FeaturedProjects.svelte";
  import SocialLinks from "#lib/components/home/SocialLinks.svelte";
  import {
    filterProjects,
    stackTags,
    tagCounts,
    topTagNames,
  } from "#lib/components/home/catalog.ts";
  import {
    columnClass,
    focusRing,
    outlineButton,
  } from "#lib/components/home/styles.ts";
  import { lazyModule } from "#lib/edit/lazy.svelte.ts";
  import type { ProjectFlag } from "#lib/edit/flags.ts";
  import { motionMs } from "#lib/motion.ts";
  import { featuredSlugs } from "#lib/project-display.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import { homepageJsonLdScript } from "#lib/structured-data.ts";
  import type { ApiAdminProject } from "#lib/bindings/index.ts";
  import type { PageData } from "./$types";
  import { css, cx } from "#styled-system/css";

  const FACET_COUNT = 7;
  const INITIAL_ROWS = 12;

  let { data }: { data: PageData } = $props();
  const projects = $derived(data.projects);
  const identity = $derived(data.settings.identity);

  // Origin comes from the canonical metadata.url (already corrected for
  // prerender/proxy), not the raw request.
  const jsonLd = $derived(
    homepageJsonLdScript(
      identity,
      data.socialLinks,
      new URL(data.metadata.url).origin,
    ),
  );

  const edit = lazyModule(
    () => import("#lib/components/edit/home.ts"),
    () => data.user !== null,
  );
  // Non-null only while the owner has editing on and its code has arrived.
  const tools = $derived(data.user && editing.on ? edit.current : null);

  let query = $state("");
  let selected = $state<string[]>([]);
  let flags = $state<ProjectFlag[]>([]);
  let showAll = $state(false);

  const activeFlags = $derived(tools ? flags : []);
  const filterActive = $derived(
    query.trim() !== "" || selected.length > 0 || activeFlags.length > 0,
  );
  const pinned = $derived(featuredSlugs(projects));

  const featured = $derived.by(() => {
    const bySlug = new Map(projects.map((p) => [p.slug, p]));
    return [...pinned].flatMap((slug) => bySlug.get(slug) ?? []);
  });

  const matches = $derived.by(() => {
    if (!filterActive) return projects;
    const found = filterProjects(projects, query, selected);
    return activeFlags.length > 0
      ? found.filter((p) => activeFlags.every((flag) => p[flag]))
      : found;
  });
  const matchedSlugs = $derived(new Set(matches.map((p) => p.slug)));
  const dimmedSlugs = $derived(
    filterActive
      ? new Set(
          featured.filter((p) => !matchedSlugs.has(p.slug)).map((p) => p.slug),
        )
      : new Set<string>(),
  );

  const rows = $derived(matches.filter((p) => !pinned.has(p.slug)));
  const visibleRows = $derived(showAll ? rows : rows.slice(0, INITIAL_ROWS));

  const counts = $derived(tagCounts(projects));
  const facets = $derived(topTagNames(counts, FACET_COUNT));

  let staggerFrom = $state<number | null>(null);

  function revealAll() {
    staggerFrom = INITIAL_ROWS;
    showAll = true;
    setTimeout(() => (staggerFrom = null), 600);
  }

  function toggleFacet(name: string) {
    selected = selected.includes(name)
      ? selected.filter((x) => x !== name)
      : [...selected, name];
  }

  function toggleFlag(flag: ProjectFlag) {
    flags = flags.includes(flag)
      ? flags.filter((x) => x !== flag)
      : [...flags, flag];
  }

  function clearFilters() {
    selected = [];
    flags = [];
    query = "";
  }
</script>

<svelte:head>
  <!-- JSON-LD requires raw injection; payload is admin-sourced and <-escaped -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html jsonLd}
</svelte:head>

{#snippet newProject()}
  {#if tools}
    {@const NewProjectButton = tools.NewProjectButton}
    <NewProjectButton />
  {/if}
{/snippet}

{#snippet rowBadge(project: ApiAdminProject)}
  {#if tools}
    {@const RowBadges = tools.RowBadges}
    <RowBadges {project} />
  {/if}
{/snippet}

{#snippet flagFacets()}
  {#if tools}
    {@const FlagFacets = tools.FlagFacets}
    <FlagFacets {projects} selected={flags} onToggle={toggleFlag} />
  {/if}
{/snippet}

<main class={cx("page-main", css({ fontFamily: "schibsted" }))}>
  <div class={columnClass}>
    <section
      class={css({ px: "20px", pt: "84px", md: { px: "0", pt: "136px" } })}
    >
      <h1 class={css({ textStyle: "type.display", color: "text.primary" })}>
        {#if tools}
          {@const IdentityField = tools.IdentityField}
          <IdentityField
            field="displayName"
            settings={data.settings}
            label="Display name"
          />
        {:else}
          {identity.displayName}
        {/if}
      </h1>
      <p
        class={css({
          mt: "8px",
          textStyle: "type.lede",
          color: "text.secondary",
          md: { mt: "12px" },
        })}
      >
        {#if tools}
          {@const IdentityField = tools.IdentityField}
          <IdentityField
            field="occupation"
            settings={data.settings}
            label="Occupation"
          />
        {:else}
          {identity.occupation}
        {/if}
      </p>
      <p
        class={css({
          mt: "18px",
          maxW: "620px",
          textStyle: "type.body",
          color: "text.primary",
          whiteSpace: "pre-line",
          md: { mt: "20px" },
        })}
      >
        {#if tools}
          {@const IdentityField = tools.IdentityField}
          <IdentityField
            field="bio"
            settings={data.settings}
            label="Bio"
            multiline
          />
        {:else}
          {identity.bio}
        {/if}
      </p>
      <SocialLinks links={data.socialLinks} />
    </section>

    {#if featured.length > 0}
      <FeaturedProjects projects={featured} now={data.now} {dimmedSlugs} />
    {/if}

    <section class={css({ mt: "40px", md: { mt: "80px" } })}>
      <ProjectFilter
        count={matches.length}
        bind:query
        {facets}
        {selected}
        onToggle={toggleFacet}
        onClear={() => {
          selected = [];
          flags = [];
        }}
        actions={tools ? newProject : undefined}
        extraFacets={tools ? flagFacets : undefined}
      />

      <ul
        class={css({
          listStyle: "none",
          m: "12px 0 0",
          p: "0 20px",
          md: {
            mt: "20px",
            px: "0",
            borderTopWidth: "1px",
            borderColor: "border",
          },
        })}
      >
        {#each visibleRows as project, i (project.slug)}
          <li
            animate:flip={{ duration: motionMs(200) }}
            in:fade={{
              duration: motionMs(150),
              delay:
                staggerFrom !== null && i >= staggerFrom
                  ? motionMs(Math.min((i - staggerFrom) * 15, 200))
                  : 0,
            }}
            out:fade={{ duration: motionMs(100) }}
            class={cx(
              css({
                borderBottomWidth: "1px",
                borderColor: "border.hairline",
              }),
              tools &&
                css({
                  position: "relative",
                  md: {
                    "&:hover > a, &:focus-within > a": {
                      bg: "bg.secondary",
                      _dark: { bg: "zinc.900" },
                    },
                  },
                }),
            )}
          >
            <ProjectRow
              {project}
              now={data.now}
              stack={stackTags(project.tags, counts)}
              badge={tools ? rowBadge : undefined}
            />
            {#if tools}
              {@const RowActions = tools.RowActions}
              <RowActions {project} />
            {/if}
          </li>
        {/each}
      </ul>

      {#if matches.length === 0}
        <div
          in:fade={{ duration: motionMs(150) }}
          out:fade={{ duration: motionMs(100) }}
          class={css({
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            px: "20px",
            py: "40px",
            color: "text.tertiary",
            textStyle: "type.ui",
            md: { px: "0" },
          })}
        >
          <p>No projects match.</p>
          <button
            type="button"
            class={cx(focusRing, outlineButton)}
            onclick={clearFilters}
          >
            Clear filters
          </button>
        </div>
      {:else if !showAll && rows.length > INITIAL_ROWS}
        <div
          in:fade={{ duration: motionMs(150) }}
          out:fade={{ duration: motionMs(100) }}
          class={css({
            p: "20px",
            md: {
              display: "flex",
              justifyContent: "center",
              p: "0",
              mt: "24px",
            },
          })}
        >
          <button
            type="button"
            class={cx(
              focusRing,
              outlineButton,
              css({ w: "full", md: { w: "auto" } }),
            )}
            onclick={revealAll}
          >
            Show {rows.length - INITIAL_ROWS} more
          </button>
        </div>
      {/if}
    </section>
  </div>
</main>

{#if page.state.discordModal?.open}
  <DiscordProfileModal
    username={page.state.discordModal.username}
    onclose={() => history.back()}
  />
{/if}
