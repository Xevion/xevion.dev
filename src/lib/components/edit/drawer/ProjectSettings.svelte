<script lang="ts">
  import { goto, refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { getLogger } from "@logtape/logtape";
  import { onMount } from "svelte";
  import { css, cx } from "#styled-system/css";
  import {
    createAdminTag,
    deleteAdminProject,
    getAdminProjects,
    getAdminTags,
    syncAdminProject,
  } from "#lib/api.ts";
  import type {
    ApiAdminProject,
    ApiProjectDetail,
    ApiTagWithCount,
    ProjectStatus,
  } from "#lib/bindings/index.ts";
  import CommitInput from "#lib/components/edit/drawer/CommitInput.svelte";
  import Drawer from "#lib/components/edit/drawer/Drawer.svelte";
  import MediaSection from "#lib/components/edit/drawer/MediaSection.svelte";
  import PickList, {
    type PickItem,
  } from "#lib/components/edit/drawer/PickList.svelte";
  import Segmented from "#lib/components/edit/drawer/Segmented.svelte";
  import SwitchRow from "#lib/components/edit/drawer/SwitchRow.svelte";
  import {
    dangerButton,
    dangerGhost,
    errorText,
    sectionLabel,
  } from "#lib/components/edit/drawer/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import {
    focusRing,
    ghostButton,
    outlineButton,
  } from "#lib/components/home/styles.ts";
  import { clearDrawer, closeDrawer } from "#lib/edit/drawer.ts";
  import {
    ACCENT_SWATCHES,
    normalizeHex,
    syncSummary,
  } from "#lib/edit/fields.ts";
  import {
    navigationGuard,
    writeProject,
    type EditsFor,
  } from "#lib/edit/project-write.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import IconX from "~icons/lucide/x";
  import IconSync from "~icons/lucide/refresh-cw";

  const logger = getLogger(["edit", "drawer", "project"]);

  const project = $derived(page.data.project as ApiProjectDetail);

  const STATUSES = [
    { value: "active", label: "Active" },
    { value: "maintained", label: "Maintained" },
    { value: "archived", label: "Archived" },
  ] as const;
  const VISIBILITY = [
    { value: "public", label: "Public" },
    { value: "hidden", label: "Hidden" },
  ] as const;

  let errors = $state<Record<string, string>>({});
  let tagCatalog = $state<ApiTagWithCount[] | null>(null);
  let projectCatalog = $state<ApiAdminProject[] | null>(null);
  let syncing = $state(false);
  let confirmingDelete = $state(false);
  let deleting = $state(false);
  let deleteError = $state<string | null>(null);

  onMount(() => {
    void getAdminTags().match(
      (tags) => (tagCatalog = tags),
      (error) => logger.warn("Tags failed to load", { error }),
    );
    void getAdminProjects().match(
      (projects) => (projectCatalog = projects),
      (error) => logger.warn("Projects failed to load", { error }),
    );
  });

  async function save(edits: EditsFor): Promise<boolean> {
    editing.report({ kind: "saving", message: "Saving" });
    const result = await writeProject(project.id, edits);
    if (result.isErr()) {
      const { fieldErrors, message } = result.error;
      errors = fieldErrors ?? { form: message };
      editing.report({ kind: "error", message: "Couldn't save" });
      return false;
    }
    errors = {};
    editing.report({ kind: "saved", message: "Saved" });
    return true;
  }

  const tagItems = $derived<PickItem[]>(
    (tagCatalog ?? [])
      .filter((t) => !project.tags.some((own) => own.id === t.id))
      .map((t) => ({ id: t.id, label: t.name, color: t.color })),
  );

  const relatedItems = $derived<PickItem[]>(
    (projectCatalog ?? [])
      .filter(
        (p) =>
          p.id !== project.id && !project.related.some((r) => r.id === p.id),
      )
      .map((p) => ({ id: p.id, label: p.name, detail: p.projectType })),
  );

  const sync = $derived(syncSummary(project, Date.now()));
  const accent = $derived(project.accentColor?.toLowerCase() ?? "");

  const withId = (list: { id: string }[], id: string) =>
    [...list.map((t) => t.id), id].filter((v, i, all) => all.indexOf(v) === i);

  async function createTag(name: string) {
    const created = await createAdminTag({ name });
    if (created.isErr()) {
      errors = { ...errors, tagIds: created.error.message };
      return;
    }
    tagCatalog = [...(tagCatalog ?? []), { ...created.value, projectCount: 0 }];
    await save((p) => ({ tagIds: withId(p.tags, created.value.id) }));
  }

  async function syncNow() {
    if (syncing) return;
    syncing = true;
    editing.report({ kind: "saving", message: "Syncing" });
    const result = await syncAdminProject(project.id);
    if (result.isErr()) {
      errors = { ...errors, githubRepo: result.error.message };
      editing.report({ kind: "error", message: "Couldn't sync" });
    } else {
      errors = {};
      await refreshAll();
      editing.report({ kind: "saved", message: "Synced" });
    }
    syncing = false;
  }

  async function remove() {
    if (deleting) return;
    deleting = true;
    deleteError = null;
    const result = await deleteAdminProject(project.id);
    if (result.isErr()) {
      deleteError = result.error.message;
      deleting = false;
      return;
    }
    editing.report({ kind: "saved", message: "Deleted" });
    await clearDrawer();
    navigationGuard.suppressed = true;
    try {
      await goto("/", { replace: true, state: {} });
    } finally {
      navigationGuard.suppressed = false;
    }
  }

  const chip = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "2px",
    h: "44px",
    pl: "14px",
    rounded: "full",
    bg: "bg.secondary",
    color: "text.primary",
    textStyle: "type.ui",
    fontWeight: "500",
    _dark: { bg: "zinc.800" },
    md: { h: "32px", pl: "12px" },
  });
  const chipRemove = css({
    display: "grid",
    placeItems: "center",
    w: "44px",
    h: "44px",
    rounded: "full",
    color: "text.tertiary",
    cursor: "pointer",
    _hover: { color: "text.primary" },
    md: { w: "32px", h: "32px" },
  });
  const group = css({ display: "flex", flexDirection: "column", gap: "8px" });
</script>

{#snippet deleteControl()}
  {#if confirmingDelete}
    <div
      class={css({
        display: "flex",
        alignItems: "center",
        gap: "8px",
        flexWrap: "wrap",
      })}
    >
      <span
        class={css({
          textStyle: "type.ui",
          fontWeight: "500",
          color: "text.primary",
        })}>Delete {project.name}?</span
      >
      <button
        type="button"
        disabled={deleting}
        onclick={() => (confirmingDelete = false)}
        class={cx(focusRing, ghostButton)}>Cancel</button
      >
      <button
        type="button"
        disabled={deleting}
        onclick={() => void remove()}
        class={cx(focusRing, dangerButton)}
        >{deleting ? "Deleting" : "Delete"}</button
      >
      {#if deleteError}
        <span class={errorText}>{deleteError}</span>
      {/if}
    </div>
  {:else}
    <button
      type="button"
      onclick={() => (confirmingDelete = true)}
      class={cx(focusRing, dangerGhost, css({ px: "0" }))}
      >Delete project</button
    >
  {/if}
{/snippet}

<Drawer label="Project settings" onclose={closeDrawer}>
  <div class={css({ display: "flex", flexDirection: "column", gap: "24px" })}>
    {#if errors.form}
      <p role="alert" class={errorText}>{errors.form}</p>
    {/if}

    <div class={group} role="group" aria-labelledby="ps-visibility">
      <span id="ps-visibility" class={sectionLabel}>Visibility</span>
      <Segmented
        label="Visibility"
        options={VISIBILITY}
        value={project.hidden ? "hidden" : "public"}
        onchange={(v) => save({ hidden: v === "hidden" })}
      />
      <SwitchRow
        label="Private source"
        description="Hides the repository link"
        checked={project.private}
        onchange={(v) => save({ private: v })}
      />
      <SwitchRow
        label="Featured"
        description="Pins it to the featured slots on the home page"
        checked={project.featured}
        onchange={(v) => save({ featured: v })}
      />
    </div>

    <div class={group} role="group" aria-labelledby="ps-status">
      <span id="ps-status" class={sectionLabel}>Status</span>
      <Segmented
        label="Status"
        options={STATUSES}
        value={project.status}
        onchange={(v: ProjectStatus) => save({ status: v })}
      />
    </div>

    <div
      class={css({
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: "24px",
        md: {
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
          gap: "16px",
        },
      })}
    >
      <CommitInput
        label="Type"
        saved={project.projectType ?? ""}
        placeholder="CLI tool"
        error={errors.projectType}
        oncommit={(v) => save({ projectType: v })}
      />
      <CommitInput
        label="Address"
        saved={project.slug}
        prefix="/"
        mono
        error={errors.slug}
        oncommit={(v) => {
          if (v !== "") return save({ slug: v });
          errors = { ...errors, slug: "The address can't be empty" };
          return false;
        }}
      />
    </div>

    <div class={group}>
      <CommitInput
        label="Repository"
        saved={project.githubRepo ?? ""}
        mono
        placeholder="owner/repo"
        error={errors.githubRepo}
        oncommit={(v) => save({ githubRepo: v })}
      />
      {#if project.githubRepo}
        <div
          class={css({
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          })}
        >
          <span
            class={css({
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              textStyle: "type.small",
              color: "text.secondary",
              minW: "0",
            })}
          >
            <span
              aria-hidden="true"
              class={css({
                w: "8px",
                h: "8px",
                rounded: "full",
                flexShrink: "0",
                bg:
                  sync.tone === "ok"
                    ? "emerald.500"
                    : sync.tone === "error"
                      ? "red.500"
                      : "zinc.400",
              })}
            ></span>
            <span class={css({ truncate: true })} title={sync.text}
              >{sync.text}</span
            >
          </span>
          <button
            type="button"
            disabled={syncing}
            onclick={() => void syncNow()}
            class={cx(focusRing, outlineButton)}
          >
            <IconSync
              aria-hidden="true"
              class={cx(
                css({ w: "14px", h: "14px" }),
                syncing &&
                  css({
                    animation: "spin",
                    _motionReduce: { animation: "none" },
                  }),
              )}
            />
            Sync now
          </button>
        </div>
      {/if}
    </div>

    <CommitInput
      label="Demo"
      saved={project.demoUrl ?? ""}
      mono
      type="url"
      placeholder="https://"
      error={errors.demoUrl}
      oncommit={(v) => save({ demoUrl: v })}
    />

    <div class={group} role="group" aria-labelledby="ps-accent">
      <span id="ps-accent" class={sectionLabel}>Accent</span>
      <div
        class={css({
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
        })}
      >
        {#each ACCENT_SWATCHES as hex (hex)}
          <button
            type="button"
            aria-label="Accent #{hex}"
            aria-pressed={accent === hex}
            onclick={() => void save({ accentColor: hex })}
            class={cx(
              focusRing,
              css({
                w: "44px",
                h: "44px",
                rounded: "12px",
                cursor: "pointer",
                md: { w: "32px", h: "32px", rounded: "8px" },
              }),
              accent === hex &&
                css({
                  boxShadow:
                    "0 0 0 2px {colors.surface}, 0 0 0 4px {colors.text.primary}",
                }),
            )}
            style:background="#{hex}"
          ></button>
        {/each}
        <div class={css({ w: "112px", md: { ml: "auto" } })}>
          <CommitInput
            label="Accent hex"
            labelHidden
            mono
            saved={accent ? `#${accent}` : ""}
            placeholder="#"
            error={errors.accentColor}
            oncommit={(v) => {
              if (v === "") return save({ accentColor: "" });
              const hex = normalizeHex(v);
              if (!hex) {
                errors = { ...errors, accentColor: "Use six hex digits" };
                return false;
              }
              return save({ accentColor: hex });
            }}
          />
        </div>
      </div>
    </div>

    <div
      class={group}
      role="group"
      aria-labelledby="ps-tags"
      aria-describedby={errors.tagIds ? "ps-tags-error" : undefined}
    >
      <span id="ps-tags" class={sectionLabel}>Tags</span>
      {#if project.tags.length > 0}
        <ul
          class={css({
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            listStyle: "none",
            m: "0",
            p: "0",
          })}
        >
          {#each project.tags as tag (tag.id)}
            <li class={chip}>
              {tag.name}
              <button
                type="button"
                aria-label="Remove {tag.name}"
                onclick={() =>
                  void save((p) => ({
                    tagIds: p.tags
                      .map((t) => t.id)
                      .filter((id) => id !== tag.id),
                  }))}
                class={cx(focusRing, chipRemove)}
              >
                <IconX
                  aria-hidden="true"
                  class={css({ w: "14px", h: "14px" })}
                />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <PickList
        trigger="Add tag"
        searchLabel="Search tags"
        items={tagItems}
        loading={tagCatalog === null}
        onpick={async (id) =>
          void (await save((p) => ({ tagIds: withId(p.tags, id) })))}
        oncreate={createTag}
      />
      {#if errors.tagIds}
        <span id="ps-tags-error" class={errorText}>{errors.tagIds}</span>
      {/if}
    </div>

    <div
      class={group}
      role="group"
      aria-labelledby="ps-related"
      aria-describedby={errors.relatedIds ? "ps-related-error" : undefined}
    >
      <span id="ps-related" class={sectionLabel}>Related</span>
      {#if project.related.length > 0}
        <ul
          class={css({
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            listStyle: "none",
            m: "0",
            p: "0",
          })}
        >
          {#each project.related as related (related.id)}
            <li
              class={css({
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                minH: "44px",
                pl: "12px",
                rounded: "8px",
                bg: "surface.secondary",
                textStyle: "type.ui",
                fontWeight: "500",
                md: { minH: "40px" },
              })}
            >
              {related.name}
              <button
                type="button"
                aria-label="Remove {related.name}"
                onclick={() =>
                  void save((p) => ({
                    relatedIds: p.related
                      .map((r) => r.id)
                      .filter((id) => id !== related.id),
                  }))}
                class={cx(
                  focusRing,
                  chipRemove,
                  css({ md: { w: "40px", h: "40px" } }),
                )}
              >
                <IconX
                  aria-hidden="true"
                  class={css({ w: "14px", h: "14px" })}
                />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <PickList
        trigger="Add project"
        searchLabel="Search projects"
        items={relatedItems}
        loading={projectCatalog === null}
        onpick={async (id) =>
          void (await save((p) => ({ relatedIds: withId(p.related, id) })))}
      />
      {#if errors.relatedIds}
        <span id="ps-related-error" class={errorText}>{errors.relatedIds}</span>
      {/if}
    </div>

    <MediaSection projectId={project.id} media={project.media} />

    <div
      class={css({
        pt: "20px",
        borderTopWidth: "1px",
        borderColor: "border.hairline",
        md: { display: "none" },
      })}
    >
      {@render deleteControl()}
    </div>
  </div>

  {#snippet footer()}
    {@render deleteControl()}
    <button
      type="button"
      onclick={closeDrawer}
      class={cx(focusRing, primaryButton)}>Done</button
    >
  {/snippet}
</Drawer>
