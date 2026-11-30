<script lang="ts">
  import { getLogger } from "@logtape/logtape";
  import { onDestroy, onMount } from "svelte";
  import { SvelteURLSearchParams } from "svelte/reactivity";
  import { css, cx } from "#styled-system/css";
  import { getOgCards } from "#lib/api.ts";
  import type { ApiOgCard } from "#lib/bindings/index.ts";
  import PanelState from "#lib/components/edit/drawer/PanelState.svelte";
  import { textInput } from "#lib/components/edit/drawer/styles.ts";
  import { focusRing, outlineButton } from "#lib/components/home/styles.ts";
  import { timeAgo } from "#lib/time.ts";

  const logger = getLogger(["edit", "drawer", "previews"]);

  interface Render {
    url?: string;
    busy?: boolean;
    error?: string;
  }

  let cards = $state<ApiOgCard[] | null>(null);
  let failed = $state(false);
  let query = $state("");
  let renders = $state<Record<string, Render>>({});

  const keyOf = (card: ApiOgCard) => card.id ?? card.type;

  async function load() {
    await getOgCards().match(
      (list) => {
        cards = list;
        failed = false;
      },
      (error) => {
        logger.warn("Preview cards failed to load", { error });
        failed = true;
      },
    );
  }

  onMount(() => void load());
  onDestroy(() => {
    for (const render of Object.values(renders))
      if (render.url) URL.revokeObjectURL(render.url);
  });

  const visible = $derived(
    (cards ?? []).filter((c) =>
      c.label.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  function paramsFor(card: ApiOgCard) {
    const params = new SvelteURLSearchParams({ type: card.type });
    if (card.id) params.set("id", card.id);
    return params;
  }

  const storedUrl = (card: ApiOgCard) =>
    `/api/previews/image?${paramsFor(card)}&v=${encodeURIComponent(card.storedAt ?? "")}`;

  async function renderNow(card: ApiOgCard) {
    const key = keyOf(card);
    if (renders[key]?.busy) return;
    renders[key] = { busy: true };
    try {
      const response = await fetch(`/api/previews/render?${paramsFor(card)}`, {
        credentials: "same-origin",
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        const message =
          body?.message ??
          `The card could not be rendered (${response.status})`;
        logger.warn("Preview render failed", {
          status: response.status,
          message,
        });
        renders[key] = { error: message };
        return;
      }
      renders[key] = { url: URL.createObjectURL(await response.blob()) };
    } catch (cause) {
      logger.warn("Preview render failed", { cause: String(cause) });
      renders[key] = {
        error: `The card could not be rendered: ${String(cause)}`,
      };
    }
  }

  function showStored(card: ApiOgCard) {
    const key = keyOf(card);
    const url = renders[key]?.url;
    if (url) URL.revokeObjectURL(url);
    delete renders[key];
  }

  function stateOf(card: ApiOgCard): {
    tone: "ok" | "warn" | "none";
    text: string;
  } {
    if (!card.storedAt) return { tone: "none", text: "Not generated" };
    if (card.stale)
      return {
        tone: "warn",
        text: `Out of date, stored ${timeAgo(card.storedAt)}`,
      };
    return { tone: "ok", text: `Stored ${timeAgo(card.storedAt)}` };
  }
</script>

<div class={css({ display: "flex", flexDirection: "column", gap: "16px" })}>
  {#if cards === null && !failed}
    <PanelState kind="loading" />
  {:else if failed}
    <PanelState
      kind="error"
      message="Link previews did not load."
      onretry={() => {
        failed = false;
        void load();
      }}
    />
  {:else}
    <input
      type="search"
      bind:value={query}
      aria-label="Search previews"
      placeholder="Search {cards?.length ?? 0} previews"
      autocomplete="off"
      class={textInput}
    />

    {#if visible.length === 0}
      <PanelState kind="empty" message="No previews match." />
    {:else}
      <ul
        class={css({
          listStyle: "none",
          m: "0",
          p: "0",
          display: "flex",
          flexDirection: "column",
          gap: "24px",
        })}
      >
        {#each visible as card (keyOf(card))}
          {@const render = renders[keyOf(card)]}
          {@const info = stateOf(card)}
          <li
            class={css({
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            })}
          >
            <div
              class={css({
                position: "relative",
                aspectRatio: "1200 / 630",
                rounded: "12px",
                overflow: "hidden",
                borderWidth: "1px",
                borderColor: "border",
                bg: "bg.secondary",
                _dark: { bg: "zinc.900" },
              })}
            >
              {#if render?.url}
                <img
                  src={render.url}
                  alt="{card.label} preview, rendered now"
                  width="1200"
                  height="630"
                  class={css({ w: "full", h: "full", objectFit: "cover" })}
                />
                <span
                  class={css({
                    position: "absolute",
                    left: "8px",
                    top: "8px",
                    px: "8px",
                    rounded: "full",
                    bg: "black/70",
                    color: "white",
                    textStyle: "type.small",
                    fontWeight: "500",
                  })}>Rendered now</span
                >
              {:else if card.storedAt}
                <img
                  src={storedUrl(card)}
                  alt="{card.label} preview"
                  width="1200"
                  height="630"
                  loading="lazy"
                  class={css({ w: "full", h: "full", objectFit: "cover" })}
                />
              {:else}
                <span
                  class={css({
                    position: "absolute",
                    inset: "0",
                    display: "grid",
                    placeItems: "center",
                    textStyle: "type.small",
                    color: "text.tertiary",
                  })}>No card stored</span
                >
              {/if}
            </div>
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
                  display: "flex",
                  flexDirection: "column",
                  minW: "0",
                })}
              >
                <span
                  class={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    textStyle: "type.ui",
                    fontWeight: "600",
                    minW: "0",
                  })}
                >
                  <span class={css({ truncate: true })}>{card.label}</span>
                  {#if card.hidden}
                    <span
                      class={css({
                        textStyle: "type.small",
                        fontWeight: "500",
                        px: "8px",
                        rounded: "full",
                        bg: "bg.secondary",
                        color: "text.secondary",
                        flexShrink: "0",
                        _dark: { bg: "zinc.800" },
                      })}>Hidden</span
                    >
                  {/if}
                </span>
                <span
                  class={css({
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    textStyle: "type.small",
                    color: "text.secondary",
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
                        info.tone === "ok"
                          ? "emerald.500"
                          : info.tone === "warn"
                            ? "amber.500"
                            : "zinc.400",
                    })}
                  ></span>
                  {info.text}
                </span>
                {#if render?.error}
                  <span
                    role="alert"
                    class={css({
                      textStyle: "type.small",
                      color: "red.600",
                      _dark: { color: "red.400" },
                    })}>{render.error}</span
                  >
                {/if}
              </span>
              {#if render?.url}
                <button
                  type="button"
                  onclick={() => showStored(card)}
                  class={cx(focusRing, outlineButton, css({ flexShrink: "0" }))}
                  >Show stored</button
                >
              {:else}
                <button
                  type="button"
                  disabled={render?.busy}
                  onclick={() => void renderNow(card)}
                  class={cx(focusRing, outlineButton, css({ flexShrink: "0" }))}
                  >{render?.busy ? "Rendering" : "Render now"}</button
                >
              {/if}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
