<script lang="ts">
  import { SvelteURLSearchParams } from "svelte/reactivity";
  import { getLogger } from "@logtape/logtape";
  import { css, cx } from "#styled-system/css";
  import Icon from "#lib/components/Icon.svelte";
  import {
    sectionLabel,
    textInput,
  } from "#lib/components/edit/drawer/styles.ts";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import { parseIconIdentifier } from "#lib/types/icons.ts";

  const logger = getLogger(["edit", "drawer", "icons"]);
  const ICONIFY = "https://api.iconify.design";
  const LIMIT = 48;

  interface Props {
    icon: string;
  }

  let { icon = $bindable() }: Props = $props();

  let query = $state("");
  let results = $state<string[]>([]);
  let searching = $state(false);
  let seq = 0;

  $effect(() => {
    const term = query.trim();
    if (!term) {
      results = [];
      searching = false;
      return undefined;
    }
    const timer = setTimeout(() => void search(term), 300);
    return () => clearTimeout(timer);
  });

  async function search(term: string) {
    const mine = ++seq;
    searching = true;
    try {
      const params = new SvelteURLSearchParams({
        query: term,
        limit: String(LIMIT),
      });
      const response = await fetch(`${ICONIFY}/search?${params}`);
      const body = response.ok
        ? ((await response.json()) as { icons?: string[] })
        : {};
      if (mine === seq)
        results = (body.icons ?? []).filter((id) => parseIconIdentifier(id));
    } catch (cause) {
      logger.warn("Icon search failed", { cause: String(cause) });
    } finally {
      if (mine === seq) searching = false;
    }
  }

  const mask = (id: string) => {
    const [collection, name] = id.split(":");
    const url = `${ICONIFY}/${collection}/${name}.svg`;
    return `background-color: currentColor; -webkit-mask: url('${url}') center / contain no-repeat; mask: url('${url}') center / contain no-repeat;`;
  };
</script>

<div
  class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
  role="group"
  aria-labelledby="tag-icon"
>
  <span id="tag-icon" class={sectionLabel}>Icon</span>
  {#if icon}
    <div class={css({ display: "flex", alignItems: "center", gap: "10px" })}>
      <span
        class={css({
          display: "grid",
          placeItems: "center",
          w: "40px",
          h: "40px",
          rounded: "8px",
          bg: "bg.secondary",
          _dark: { bg: "zinc.800" },
        })}
      >
        <Icon {icon} sizeClass={css({ w: "20px", h: "20px" })} />
      </span>
      <span
        class={css({
          flex: "1",
          textStyle: "type.small",
          color: "text.secondary",
          truncate: true,
        })}>{icon}</span
      >
      <button
        type="button"
        class={cx(focusRing, ghostButton)}
        onclick={() => (icon = "")}>Clear</button
      >
    </div>
  {/if}
  <input
    type="search"
    bind:value={query}
    aria-label="Search icons"
    placeholder="Search icons"
    autocomplete="off"
    class={textInput}
  />
  {#if results.length > 0}
    <ul
      class={css({
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(44px, 1fr))",
        gap: "4px",
        listStyle: "none",
        m: "0",
        p: "0",
        maxH: "200px",
        overflowY: "auto",
      })}
    >
      {#each results as id (id)}
        <li>
          <button
            type="button"
            title={id}
            aria-label={id}
            onclick={() => {
              icon = id;
              query = "";
            }}
            class={cx(
              focusRing,
              css({
                display: "grid",
                placeItems: "center",
                w: "full",
                h: "44px",
                rounded: "8px",
                cursor: "pointer",
                color: "text.primary",
                _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
              }),
            )}
          >
            <span
              aria-hidden="true"
              class={css({ w: "22px", h: "22px" })}
              style={mask(id)}
            ></span>
          </button>
        </li>
      {/each}
    </ul>
  {:else if query.trim() && !searching}
    <p class={css({ textStyle: "type.small", color: "text.tertiary" })}>
      No icons found
    </p>
  {/if}
</div>
