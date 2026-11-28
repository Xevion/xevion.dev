<script lang="ts">
  import { tick } from "svelte";
  import { css, cx } from "#styled-system/css";
  import { focusRing, ghostIconButton } from "#lib/components/home/styles.ts";
  import IconSearch from "~icons/lucide/search";

  interface Props {
    /** Projects currently listed. */
    count: number;
    query: string;
    /** Facet tag names, most-used first. */
    facets: string[];
    selected: string[];
    onToggle: (name: string) => void;
    onClear: () => void;
  }

  let {
    count,
    query = $bindable(),
    facets,
    selected,
    onToggle,
    onClear,
  }: Props = $props();

  let searchOpen = $state(false);
  let input = $state<HTMLInputElement>();

  const fieldVisible = $derived(searchOpen || query.length > 0);

  async function toggleSearch() {
    searchOpen = !searchOpen;
    if (searchOpen) {
      await tick();
      input?.focus();
    }
  }

  const chipClass = (on: boolean) =>
    cx(
      focusRing,
      css(
        {
          flexShrink: "0",
          h: "44px",
          px: "16px",
          rounded: "full",
          borderWidth: "1px",
          borderColor: "border",
          bg: "surface",
          color: "text.secondary",
          fontFamily: "schibsted",
          textStyle: "type.ui",
          fontWeight: "500",
          whiteSpace: "nowrap",
          maxW: "full",
          overflow: "hidden",
          textOverflow: "ellipsis",
          cursor: "pointer",
          transition:
            "background-color {durations.fast} {easings.standard}, border-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
          _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
          _active: { transform: "scale(.97)" },
          _motionReduce: { transition: "none", _active: { transform: "none" } },
          md: { h: "32px", px: "12px" },
        },
        on && {
          bg: "text.primary",
          borderColor: "text.primary",
          color: "bg.primary",
          _hover: { bg: "text.primary", _dark: { bg: "text.primary" } },
        },
      ),
    );
</script>

<div
  class={css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    pl: "20px",
    pr: "8px",
    md: { flexWrap: "nowrap", gap: "24px", px: "0" },
  })}
>
  <h2 class={css({ textStyle: "type.h2", color: "text.primary" })}>
    Projects
    <span class={css({ fontWeight: "500", color: "text.tertiary" })}
      >{count}</span
    >
  </h2>

  <button
    type="button"
    aria-label="Search projects"
    aria-expanded={fieldVisible}
    onclick={toggleSearch}
    class={cx(focusRing, ghostIconButton, css({ md: { display: "none" } }))}
  >
    <IconSearch class={css({ w: "20px", h: "20px" })} aria-hidden="true" />
  </button>

  <!-- Visibility flips at once on open so the input can take focus, and only after the fade on close. -->
  <div
    class={css({
      order: "3",
      flexBasis: "100%",
      display: "grid",
      gridTemplateRows: "0fr",
      opacity: "0",
      visibility: "hidden",
      transition:
        "grid-template-rows {durations.base} {easings.standard}, opacity {durations.base} {easings.standard}, visibility 0s linear {durations.base}",
      _motionReduce: { transition: "none" },
      md: {
        order: "0",
        display: "contents",
        opacity: "1",
        visibility: "visible",
      },
    })}
    style:grid-template-rows={fieldVisible ? "1fr" : undefined}
    style:opacity={fieldVisible ? "1" : undefined}
    style:visibility={fieldVisible ? "visible" : undefined}
    style:transition-delay={fieldVisible ? "0s" : undefined}
  >
    <div
      class={css({
        minH: "0",
        overflow: "hidden",
        md: { display: "contents" },
      })}
    >
      <label
        class={css({
          display: "flex",
          alignItems: "center",
          gap: "8px",
          h: "44px",
          mt: "4px",
          mr: "12px",
          px: "12px",
          rounded: "12px",
          borderWidth: "1px",
          borderColor: "border",
          bg: "surface",
          color: "text.tertiary",
          cursor: "text",
          _focusWithin: { borderColor: "text.tertiary" },
          md: {
            w: "280px",
            h: "40px",
            mt: "0",
            mr: "0",
            rounded: "8px",
          },
        })}
      >
        <IconSearch
          class={css({ w: "16px", h: "16px", flexShrink: "0" })}
          aria-hidden="true"
        />
        <input
          bind:this={input}
          bind:value={query}
          type="search"
          placeholder="Search"
          aria-label="Search projects"
          class={css({
            w: "full",
            minW: "0",
            bg: "transparent",
            color: "text.primary",
            fontFamily: "schibsted",
            textStyle: "type.ui",
            outline: "none",
            _placeholder: { color: "text.tertiary" },
          })}
        />
      </label>
    </div>
  </div>
</div>

<div
  role="group"
  aria-label="Filter by tag"
  class={css({
    display: "flex",
    gap: "8px",
    mt: "8px",
    px: "20px",
    overflowX: "auto",
    scrollbarWidth: "none",
    "&::-webkit-scrollbar": { display: "none" },
    md: {
      flexWrap: "wrap",
      gap: "6px",
      mt: "16px",
      px: "0",
      overflowX: "visible",
    },
  })}
>
  <button
    type="button"
    aria-pressed={selected.length === 0}
    class={chipClass(selected.length === 0)}
    onclick={onClear}
  >
    All
  </button>
  {#each facets as name (name)}
    {@const on = selected.includes(name)}
    <button
      type="button"
      aria-pressed={on}
      class={chipClass(on)}
      onclick={() => onToggle(name)}
    >
      {name}
    </button>
  {/each}
</div>
