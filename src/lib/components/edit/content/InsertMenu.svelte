<script lang="ts">
  import type { Component } from "svelte";
  import { css, cx } from "#styled-system/css";
  import {
    menuRow,
    panelSurface,
  } from "#lib/components/edit/content/styles.ts";
  import type { SlashMenuState } from "#lib/edit/content/slash.svelte.ts";
  import IconType from "~icons/lucide/type";
  import IconH2 from "~icons/lucide/heading-2";
  import IconH3 from "~icons/lucide/heading-3";
  import IconH4 from "~icons/lucide/heading-4";
  import IconList from "~icons/lucide/list";
  import IconListOrdered from "~icons/lucide/list-ordered";
  import IconQuote from "~icons/lucide/quote";
  import IconCode from "~icons/lucide/square-code";
  import IconMinus from "~icons/lucide/minus";
  import IconInfo from "~icons/lucide/info";
  import IconDetails from "~icons/lucide/chevrons-down-up";
  import IconSidenote from "~icons/lucide/panel-right";
  import IconImage from "~icons/lucide/image";

  let { menu }: { menu: SlashMenuState } = $props();

  const ICONS: Record<string, Component> = {
    text: IconType,
    h2: IconH2,
    h3: IconH3,
    h4: IconH4,
    bullet: IconList,
    numbered: IconListOrdered,
    quote: IconQuote,
    code: IconCode,
    divider: IconMinus,
    callout: IconInfo,
    details: IconDetails,
    sidenote: IconSidenote,
    media: IconImage,
  };

  let list = $state<HTMLDivElement>();

  $effect(() => {
    list
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  });
</script>

<div
  bind:this={list}
  role="listbox"
  aria-label="Insert block"
  class={cx(
    panelSurface,
    css({
      display: "flex",
      flexDirection: "column",
      gap: "2px",
      w: "min(300px, calc(100vw - 16px))",
      maxH: "var(--menu-max, 320px)",
      overflowY: "auto",
    }),
  )}
>
  {#if menu.items.length === 0}
    <div class={css({ px: "10px", py: "10px", color: "text.tertiary" })}>
      No matching blocks
    </div>
  {:else}
    {#each menu.items as item, i (item.id)}
      {@const Icon = ICONS[item.id]}
      <button
        type="button"
        role="option"
        aria-selected={i === menu.selectedIndex}
        onmousedown={(event) => {
          event.preventDefault();
          menu.select(item);
        }}
        onmouseenter={() => (menu.selectedIndex = i)}
        class={cx(
          menuRow,
          css({
            gap: "12px",
            py: "4px",
            "&[aria-selected='true']": {
              bg: "bg.secondary",
              _dark: { bg: "zinc.800" },
            },
          }),
        )}
      >
        {#if Icon}
          <Icon
            aria-hidden="true"
            class={css({
              w: "18px",
              h: "18px",
              flexShrink: "0",
              color: "text.secondary",
            })}
          />
        {/if}
        <span
          class={css({ display: "flex", flexDirection: "column", minW: "0" })}
        >
          <span class={css({ fontWeight: "500" })}>{item.title}</span>
          <span class={css({ textStyle: "type.small", color: "text.tertiary" })}
            >{item.hint}</span
          >
        </span>
      </button>
    {/each}
  {/if}
</div>
