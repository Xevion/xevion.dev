<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { fly } from "svelte/transition";
  import { quintOut } from "svelte/easing";
  import { css, cx } from "#styled-system/css";
  import Drawer from "#lib/components/edit/drawer/Drawer.svelte";
  import PreviewsTab from "#lib/components/edit/drawer/PreviewsTab.svelte";
  import SessionsTab from "#lib/components/edit/drawer/SessionsTab.svelte";
  import SiteTab from "#lib/components/edit/drawer/SiteTab.svelte";
  import TagsTab from "#lib/components/edit/drawer/TagsTab.svelte";
  import { errorText } from "#lib/components/edit/drawer/styles.ts";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import {
    clearDrawer,
    closeDrawer,
    rememberManageTab,
    replaceDrawer,
  } from "#lib/edit/drawer.ts";
  import { MANAGE_TABS, type ManageTab } from "#lib/edit/drawer-state.ts";
  import { DURATION_BASE, motionMs } from "#lib/motion.ts";
  import { authStore } from "#lib/stores/auth.svelte.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import type { ApiAccountSummary } from "#lib/bindings/index.ts";
  import IconSignOut from "~icons/lucide/log-out";

  interface Props {
    tab: ManageTab;
    tag?: string;
  }

  let { tab, tag }: Props = $props();

  const account = $derived(page.data.user as ApiAccountSummary | null);
  const counts = $derived<Partial<Record<ManageTab, number>>>({
    tags: account?.tagCount,
    sessions: account?.sessionCount,
  });
  const index = $derived(MANAGE_TABS.findIndex((t) => t.id === tab));

  const STRIP_EDGE = 8;

  let tabEls = $state<Record<string, HTMLElement>>({});
  let strip = $state<HTMLElement>();
  let mark = $state({ x: 0, w: 0 });
  let settled = $state(false);
  let direction = 1;
  // svelte-ignore state_referenced_locally
  let previous = index;

  $effect.pre(() => {
    direction = index >= previous ? 1 : -1;
    previous = index;
  });

  $effect(() => {
    rememberManageTab(tab);
    const el = tabEls[tab];
    if (!el) return;
    mark = { x: el.offsetLeft, w: el.offsetWidth };
    if (strip) {
      const start = el.offsetLeft - STRIP_EDGE;
      const end = el.offsetLeft + el.offsetWidth + STRIP_EDGE;
      const left =
        start < strip.scrollLeft
          ? start
          : end > strip.scrollLeft + strip.clientWidth
            ? end - strip.clientWidth
            : strip.scrollLeft;
      strip.scrollTo({
        left: Math.max(0, left),
        behavior: settled ? "smooth" : "instant",
      });
    }
    const frame = requestAnimationFrame(() => (settled = true));
    return () => cancelAnimationFrame(frame);
  });

  function onkeydown(event: KeyboardEvent) {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    const next =
      MANAGE_TABS[(index + step + MANAGE_TABS.length) % MANAGE_TABS.length]!;
    event.preventDefault();
    replaceDrawer({ kind: "manage", tab: next.id });
    queueMicrotask(() => tabEls[next.id]?.focus());
  }

  let signingOut = false;
  let signOutError = $state<string | null>(null);

  async function signOut() {
    if (signingOut) return;
    if (editing.bar?.dirty && !confirm("Discard unsaved changes and sign out?"))
      return;
    signingOut = true;
    signOutError = null;
    const failure = await authStore.logout();
    if (failure) {
      signOutError = failure.message;
      signingOut = false;
      return;
    }
    await clearDrawer();
    editing.clear();
    await goto("/", { refreshAll: true });
    signingOut = false;
  }

  const panelIn = () => ({
    x: 14 * direction,
    duration: motionMs(DURATION_BASE),
    easing: quintOut,
  });
</script>

<Drawer
  label="Manage"
  heading={false}
  onclose={closeDrawer}
  scrollKey={tab}
  footerMobile
>
  {#snippet nav()}
    <div
      bind:this={strip}
      role="tablist"
      aria-label="Manage"
      tabindex="-1"
      {onkeydown}
      class={css({
        position: "relative",
        display: "flex",
        gap: "0",
        px: "8px",
        overflowX: "auto",
        scrollbarWidth: "none",
        flexShrink: "0",
        borderBottomWidth: "1px",
        borderColor: "border.hairline",
        md: { gap: "2px", px: "18px" },
      })}
    >
      {#each MANAGE_TABS as item (item.id)}
        {@const on = item.id === tab}
        <button
          bind:this={tabEls[item.id]}
          type="button"
          role="tab"
          id="manage-tab-{item.id}"
          aria-selected={on}
          aria-controls="manage-panel"
          tabindex={on ? 0 : -1}
          onclick={() => replaceDrawer({ kind: "manage", tab: item.id })}
          class={cx(
            focusRing,
            css({
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              h: "48px",
              px: "6px",
              flexShrink: "0",
              color: "text.secondary",
              fontFamily: "schibsted",
              textStyle: "type.ui",
              fontWeight: "500",
              whiteSpace: "nowrap",
              cursor: "pointer",
              transition: "color {durations.fast} {easings.standard}",
              _hover: { color: "text.primary" },
              _motionReduce: { transition: "none" },
              md: { px: "10px" },
            }),
            on && css({ color: "text.primary", fontWeight: "600" }),
          )}
        >
          {item.label}
          {#if counts[item.id] !== undefined}
            <span
              class={css({
                textStyle: "type.small",
                fontWeight: "500",
                color: "text.tertiary",
                fontVariantNumeric: "tabular-nums",
              })}>{counts[item.id]}</span
            >
          {/if}
        </button>
      {/each}
      <span
        aria-hidden="true"
        class={css({
          position: "absolute",
          left: "0",
          bottom: "-1px",
          h: "2px",
          bg: "text.primary",
          pointerEvents: "none",
        })}
        style:width="{mark.w}px"
        style:transform="translateX({mark.x}px)"
        style:transition={settled
          ? "transform var(--durations-base) var(--easings-standard), width var(--durations-base) var(--easings-standard)"
          : "none"}
        style:opacity={mark.w ? 1 : 0}
      ></span>
    </div>
  {/snippet}

  {#key tab}
    <div
      in:fly={panelIn()}
      role="tabpanel"
      id="manage-panel"
      aria-labelledby="manage-tab-{tab}"
      tabindex="-1"
      class={css({ outline: "none" })}
    >
      {#if tab === "tags"}
        <TagsTab {tag} />
      {:else if tab === "sessions"}
        <SessionsTab />
      {:else if tab === "previews"}
        <PreviewsTab />
      {:else}
        <SiteTab />
      {/if}
    </div>
  {/key}

  {#snippet footer()}
    <span
      class={css({
        display: "flex",
        alignItems: "center",
        gap: "10px",
        minW: "0",
      })}
    >
      <span
        aria-hidden="true"
        class={css({
          display: "grid",
          placeItems: "center",
          w: "32px",
          h: "32px",
          flexShrink: "0",
          rounded: "full",
          borderWidth: "1px",
          borderColor: "border",
          bg: "surface.secondary",
          color: "text.secondary",
          fontSize: "12px",
          fontWeight: "700",
        })}>{account?.initials}</span
      >
      <span
        class={css({
          textStyle: "type.ui",
          fontWeight: "500",
          color: "text.primary",
          truncate: true,
        })}>{account?.username}</span
      >
    </span>
    <span
      class={css({
        display: "flex",
        alignItems: "center",
        gap: "10px",
        minW: "0",
      })}
    >
      {#if signOutError}
        <span
          role="alert"
          title={signOutError}
          class={cx(errorText, css({ truncate: true }))}>Couldn't sign out</span
        >
      {/if}
      <button
        type="button"
        onclick={() => void signOut()}
        class={cx(focusRing, ghostButton, css({ gap: "8px", flexShrink: "0" }))}
      >
        <IconSignOut aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
        Sign out
      </button>
    </span>
  {/snippet}
</Drawer>
