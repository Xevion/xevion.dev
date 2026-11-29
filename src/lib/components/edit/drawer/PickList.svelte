<script lang="ts" module>
  import { css } from "#styled-system/css";

  export interface PickItem {
    id: string;
    label: string;
    color?: string;
    detail?: string;
  }

  const rowButton = css({
    display: "flex",
    alignItems: "center",
    gap: "10px",
    w: "full",
    minH: "44px",
    px: "10px",
    rounded: "8px",
    color: "text.primary",
    fontFamily: "schibsted",
    textStyle: "type.ui",
    textAlign: "left",
    cursor: "pointer",
    _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
    md: { minH: "40px" },
  });
</script>

<script lang="ts">
  import { tick } from "svelte";
  import { cx } from "#styled-system/css";
  import { focusRing, outlineButton } from "#lib/components/home/styles.ts";
  import { textInput } from "#lib/components/edit/drawer/styles.ts";
  import IconPlus from "~icons/lucide/plus";

  interface Props {
    /** Names the trigger, e.g. "Add tag". */
    trigger: string;
    searchLabel: string;
    items: readonly PickItem[];
    onpick: (id: string) => void | Promise<void>;
    /** When set, text with no exact match offers to create it. */
    oncreate?: (text: string) => void | Promise<void>;
    loading?: boolean;
  }

  let {
    trigger,
    searchLabel,
    items,
    onpick,
    oncreate,
    loading = false,
  }: Props = $props();

  let open = $state(false);
  let query = $state("");
  let input = $state<HTMLInputElement>();
  let button = $state<HTMLButtonElement>();
  let list = $state<HTMLElement>();

  const matches = $derived(
    items.filter((i) =>
      i.label.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  const canCreate = $derived(
    !!oncreate &&
      query.trim() !== "" &&
      !items.some((i) => i.label.toLowerCase() === query.trim().toLowerCase()),
  );

  async function show() {
    open = true;
    await tick();
    input?.focus();
  }

  function hide(returnFocus: boolean) {
    open = false;
    query = "";
    if (returnFocus) button?.focus();
  }

  async function pick(id: string) {
    await onpick(id);
    hide(true);
  }

  async function create() {
    const text = query.trim();
    await oncreate?.(text);
    hide(true);
  }

  function options(): HTMLElement[] {
    return list ? [...list.querySelectorAll<HTMLElement>("button")] : [];
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      hide(true);
      return;
    }
    const all = options();
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      all[Math.min(at + 1, all.length - 1)]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (at <= 0) input?.focus();
      else all[at - 1]?.focus();
    }
  }
</script>

<div class={css({ display: "flex", flexDirection: "column", gap: "8px" })}>
  {#if open}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      {onkeydown}
      class={css({
        borderWidth: "1px",
        borderColor: "border",
        rounded: "12px",
        overflow: "hidden",
        md: { rounded: "8px" },
      })}
    >
      <input
        bind:this={input}
        bind:value={query}
        type="search"
        aria-label={searchLabel}
        placeholder="Search"
        autocomplete="off"
        class={cx(
          textInput,
          css({ borderWidth: "0", rounded: "0", borderBottomWidth: "1px" }),
        )}
      />
      <div
        bind:this={list}
        class={css({ maxH: "220px", overflowY: "auto", p: "4px" })}
      >
        {#if canCreate}
          <button
            type="button"
            onclick={create}
            class={cx(focusRing, rowButton)}
          >
            <IconPlus
              aria-hidden="true"
              class={css({ w: "16px", h: "16px" })}
            />
            Create "{query.trim()}"
          </button>
        {/if}
        {#each matches as item (item.id)}
          <button
            type="button"
            onclick={() => pick(item.id)}
            class={cx(focusRing, rowButton)}
          >
            {#if item.color}
              <span
                aria-hidden="true"
                class={css({
                  w: "10px",
                  h: "10px",
                  rounded: "3px",
                  flexShrink: "0",
                })}
                style:background="#{item.color}"
              ></span>
            {/if}
            <span class={css({ flex: "1", truncate: true })}>{item.label}</span>
            {#if item.detail}
              <span
                class={css({ textStyle: "type.small", color: "text.tertiary" })}
                >{item.detail}</span
              >
            {/if}
          </button>
        {/each}
        {#if matches.length === 0 && !canCreate}
          <p
            class={css({
              px: "10px",
              py: "12px",
              textStyle: "type.small",
              color: "text.tertiary",
            })}
          >
            {loading ? "Loading" : "Nothing to add"}
          </p>
        {/if}
      </div>
    </div>
  {/if}
  <button
    bind:this={button}
    type="button"
    aria-expanded={open}
    onclick={() => (open ? hide(false) : void show())}
    class={cx(
      focusRing,
      outlineButton,
      css({ alignSelf: "flex-start", borderStyle: "dashed" }),
    )}
  >
    <IconPlus aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
    {trigger}
  </button>
</div>
