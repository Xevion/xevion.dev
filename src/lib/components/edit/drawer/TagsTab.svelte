<script lang="ts">
  import { getLogger } from "@logtape/logtape";
  import { onMount } from "svelte";
  import { css, cx } from "#styled-system/css";
  import { getAdminTags } from "#lib/api.ts";
  import type { ApiTagWithCount } from "#lib/bindings/index.ts";
  import PanelState from "#lib/components/edit/drawer/PanelState.svelte";
  import TagEditor from "#lib/components/edit/drawer/TagEditor.svelte";
  import { textInput } from "#lib/components/edit/drawer/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import { focusRing, ghostIconButton } from "#lib/components/home/styles.ts";
  import { closeDrawer, pushDrawer } from "#lib/edit/drawer.ts";
  import IconPencil from "~icons/lucide/pencil";

  const logger = getLogger(["edit", "drawer", "tags"]);

  interface Props {
    /** A tag id, "new", or nothing for the list. */
    tag?: string;
  }

  let { tag }: Props = $props();

  let tags = $state<ApiTagWithCount[] | null>(null);
  let failed = $state(false);
  let query = $state("");

  async function load() {
    await getAdminTags().match(
      (list) => {
        tags = [...list].sort((a, b) => b.projectCount - a.projectCount);
        failed = false;
      },
      (error) => {
        logger.warn("Tags failed to load", { error });
        failed = true;
      },
    );
  }

  onMount(() => void load());

  const visible = $derived(
    (tags ?? []).filter((t) =>
      t.name.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  const editing = $derived(
    tag && tag !== "new" ? (tags?.find((t) => t.id === tag) ?? null) : null,
  );

  async function done() {
    await load();
    closeDrawer();
  }
</script>

{#if tag === "new" || editing}
  {#key tag}
    <TagEditor tag={tag === "new" ? null : editing} ondone={done} />
  {/key}
{:else}
  <div class={css({ display: "flex", flexDirection: "column", gap: "12px" })}>
    <div class={css({ display: "flex", gap: "8px" })}>
      <input
        type="search"
        bind:value={query}
        aria-label="Search tags"
        placeholder={tags ? `Search ${tags.length} tags` : "Search tags"}
        autocomplete="off"
        class={cx(textInput, css({ flex: "1" }))}
      />
      <button
        type="button"
        onclick={() => pushDrawer({ kind: "manage", tab: "tags", tag: "new" })}
        class={cx(focusRing, primaryButton)}>New tag</button
      >
    </div>

    {#if tags === null && !failed}
      <PanelState kind="loading" />
    {:else if failed}
      <PanelState
        kind="error"
        message="Tags did not load."
        onretry={() => {
          failed = false;
          void load();
        }}
      />
    {:else if visible.length === 0}
      <PanelState
        kind="empty"
        message={query.trim() ? "No tags match." : "No tags yet."}
      />
    {:else}
      <ul
        class={css({
          listStyle: "none",
          m: "0",
          p: "0",
          display: "flex",
          flexDirection: "column",
          gap: "2px",
          mx: "-12px",
        })}
      >
        {#each visible as item (item.id)}
          <li
            class={css({
              display: "flex",
              alignItems: "center",
              gap: "12px",
              minH: "52px",
              pl: "12px",
              pr: "4px",
              rounded: "8px",
              _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
            })}
          >
            <span
              aria-hidden="true"
              class={css({
                w: "12px",
                h: "12px",
                rounded: "4px",
                flexShrink: "0",
              })}
              style:background={item.color ? `#${item.color}` : "#71717a"}
            ></span>
            <span
              class={css({
                flex: "1",
                minW: "0",
                textStyle: "type.ui",
                fontWeight: "500",
                truncate: true,
              })}>{item.name}</span
            >
            <span
              class={css({
                textStyle: "type.small",
                color: "text.tertiary",
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              })}
              >{item.projectCount} project{item.projectCount === 1
                ? ""
                : "s"}</span
            >
            <button
              type="button"
              aria-label="Edit {item.name}"
              onclick={() =>
                pushDrawer({ kind: "manage", tab: "tags", tag: item.id })}
              class={cx(focusRing, ghostIconButton)}
            >
              <IconPencil
                aria-hidden="true"
                class={css({ w: "16px", h: "16px" })}
              />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}
