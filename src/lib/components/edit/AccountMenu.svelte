<script lang="ts">
  import { tick } from "svelte";
  import { goto } from "$app/navigation";
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { authStore } from "#lib/stores/auth.svelte.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import type { ApiAccountSummary } from "#lib/bindings/index.ts";

  interface Props {
    account: ApiAccountSummary;
  }

  let { account }: Props = $props();

  let open = $state(false);
  let trigger = $state<HTMLButtonElement>();
  let menu = $state<HTMLElement>();

  const items = $derived([
    {
      label: "Tags",
      href: "/admin/tags",
      count: account.tagCount,
    },
    {
      label: "Sessions",
      href: "/admin/sessions",
      count: account.sessionCount,
    },
    { label: "Link previews", href: "/admin/og" },
    { label: "Site settings", href: "/admin/settings" },
  ]);

  function entries(): HTMLElement[] {
    return menu
      ? [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      : [];
  }

  async function show() {
    open = true;
    await tick();
    entries()[0]?.focus();
  }

  function close(returnFocus: boolean) {
    open = false;
    if (returnFocus) trigger?.focus();
  }

  function onTriggerKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) void show();
    }
  }

  function onMenuKeydown(event: KeyboardEvent) {
    const list = entries();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => {
      event.preventDefault();
      list.at(to % list.length)?.focus();
    };
    switch (event.key) {
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      case "ArrowDown":
        move(at + 1);
        break;
      case "ArrowUp":
        move(at <= 0 ? list.length - 1 : at - 1);
        break;
      case "Home":
        move(0);
        break;
      case "End":
        move(list.length - 1);
        break;
    }
  }

  function onWindowPointerdown(event: PointerEvent) {
    if (!open) return;
    const target = event.target as Node;
    if (!menu?.contains(target) && !trigger?.contains(target)) close(false);
  }

  async function signOut() {
    close(false);
    await authStore.logout();
    editing.clear();
    await goto("/", { refreshAll: true });
  }

  const itemClass = cx(
    focusRing,
    css({
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      w: "full",
      h: "44px",
      px: "10px",
      rounded: "8px",
      color: "text.primary",
      fontFamily: "schibsted",
      textStyle: "type.ui",
      textAlign: "left",
      textDecoration: "none",
      cursor: "pointer",
      _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
      _focus: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
      md: { h: "40px" },
    }),
  );
</script>

<svelte:window onpointerdown={onWindowPointerdown} />

<div class={css({ position: "relative" })}>
  <button
    bind:this={trigger}
    type="button"
    aria-label="Account"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => (open ? close(false) : show())}
    onkeydown={onTriggerKeydown}
    class={cx(
      focusRing,
      css({
        display: "grid",
        placeItems: "center",
        w: "44px",
        h: "44px",
        rounded: "full",
        borderWidth: "1px",
        borderColor: "border",
        bg: "surface.secondary",
        color: "text.secondary",
        fontFamily: "schibsted",
        fontSize: "13px",
        fontWeight: "700",
        cursor: "pointer",
        transition:
          "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
        _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
        _active: { transform: "scale(.96)" },
        _motionReduce: { transition: "none", _active: { transform: "none" } },
        md: { w: "40px", h: "40px" },
      }),
    )}
  >
    {account.initials}
  </button>

  {#if open}
    <div
      bind:this={menu}
      role="menu"
      aria-label="Account"
      tabindex="-1"
      onkeydown={onMenuKeydown}
      class={css({
        position: "absolute",
        right: "0",
        top: "calc(100% + 8px)",
        w: "232px",
        p: "6px",
        rounded: "12px",
        borderWidth: "1px",
        borderColor: "border",
        bg: "surface",
        boxShadow: "0 16px 40px -12px rgba(24,24,27,.22)",
        zIndex: "1",
      })}
    >
      {#each items as item (item.href)}
        <a
          role="menuitem"
          href={item.href}
          class={itemClass}
          onclick={() => close(false)}
        >
          {item.label}
          {#if item.count !== undefined}
            <span
              class={css({
                textStyle: "type.small",
                color: "text.tertiary",
                fontVariantNumeric: "tabular-nums",
              })}>{item.count}</span
            >
          {/if}
        </a>
      {/each}
      <div
        role="separator"
        class={css({ h: "1px", my: "4px", bg: "border.hairline" })}
      ></div>
      <button type="button" role="menuitem" class={itemClass} onclick={signOut}>
        Sign out
      </button>
    </div>
  {/if}
</div>
