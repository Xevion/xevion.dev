<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { quintOut } from "svelte/easing";
  import { OverlayScrollbars } from "overlayscrollbars";
  import { css, cx } from "#styled-system/css";
  import { portal } from "#lib/actions/portal.ts";
  import { focusRing, ghostIconButton } from "#lib/components/home/styles.ts";
  import { takeOpener } from "#lib/edit/drawer.ts";
  import { DURATION_BASE, motionMs } from "#lib/motion.ts";
  import IconX from "~icons/lucide/x";

  interface Props {
    /** Accessible name; also the visible heading when `heading` is set. */
    label: string;
    heading?: boolean;
    onclose: () => void;
    /** Rendered under the heading row, for tab strips. */
    nav?: Snippet;
    footer?: Snippet;
    /** Shows the footer on mobile too; by default it is desktop only. */
    footerMobile?: boolean;
    /** The body scrolls back to the top whenever this changes. */
    scrollKey?: unknown;
    children: Snippet;
  }

  let {
    label,
    heading = true,
    onclose,
    nav,
    footer,
    footerMobile = false,
    scrollKey,
    children,
  }: Props = $props();

  const titleId = `drawer-${Math.random().toString(36).slice(2, 9)}`;
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  let root = $state<HTMLElement>();
  let panel = $state<HTMLElement>();
  let scroller = $state<HTMLElement>();
  let scrolled = false;

  $effect(() => {
    void scrollKey;
    if (scrolled) scroller?.scrollTo({ top: 0 });
    scrolled = true;
  });

  function isDesktop(node: Element): boolean {
    return !!node.ownerDocument.defaultView?.matchMedia("(min-width: 768px)")
      .matches;
  }

  function slide(node: Element) {
    const x = isDesktop(node);
    return {
      duration: motionMs(DURATION_BASE),
      easing: quintOut,
      css: (_t: number, u: number) =>
        `transform: translate${x ? "X" : "Y"}(${u * 100}%)`,
    };
  }

  function veil(node: Element) {
    const target = Number(getComputedStyle(node).opacity) || 1;
    return {
      duration: motionMs(DURATION_BASE),
      easing: quintOut,
      css: (t: number) => `opacity: ${t * target}`,
    };
  }

  function focusables(): HTMLElement[] {
    return panel
      ? [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
          (el) => el.offsetParent !== null,
        )
      : [];
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      if (event.defaultPrevented) return;
      event.preventDefault();
      onclose();
      return;
    }
    if (event.key !== "Tab") return;
    const list = focusables();
    if (list.length === 0) {
      event.preventDefault();
      panel?.focus();
      return;
    }
    const first = list[0]!;
    const last = list[list.length - 1]!;
    const active = document.activeElement;
    if (!panel?.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // A view swap can remove the focused control; keep focus inside the dialog.
  function onfocusout() {
    setTimeout(() => {
      if (panel?.isConnected && !panel.contains(document.activeElement))
        panel.focus({ preventScroll: true });
    });
  }

  // Only the drawer stays reachable: everything else on the page is inert.
  function isolate(keep: HTMLElement): () => void {
    const inerted = [...document.body.children].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement &&
        el !== keep &&
        !el.hasAttribute("inert") &&
        el.tagName !== "SCRIPT",
    );
    for (const el of inerted) el.inert = true;
    return () => {
      for (const el of inerted) el.inert = false;
    };
  }

  // The body is scrolled by OverlayScrollbars on <html>, so the lock goes
  // through its options; a plain overflow rule would be overridden.
  function lockScroll(): () => void {
    const os = OverlayScrollbars(document.body);
    if (!os) {
      const html = document.documentElement;
      const before = html.style.overflow;
      html.style.overflow = "hidden";
      return () => (html.style.overflow = before);
    }
    const before = os.options().overflow.y;
    os.options({ overflow: { y: "hidden" } });
    return () => os.options({ overflow: { y: before } });
  }

  onMount(() => {
    const opener = takeOpener() ?? document.activeElement;
    const keep = root!;
    const unlock = lockScroll();
    const release = isolate(keep);
    panel?.focus({ preventScroll: true });

    return () => {
      release();
      unlock();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  });
</script>

<svelte:window {onkeydown} />

<div
  bind:this={root}
  use:portal
  role="presentation"
  class={css({ position: "fixed", inset: "0", zIndex: "60" })}
>
  <div
    aria-hidden="true"
    transition:veil|global
    onclick={onclose}
    class={css({
      position: "absolute",
      inset: "0",
      bg: "rgba(24,24,27,.38)",
      md: { bg: "rgba(24,24,27,.32)" },
    })}
  ></div>

  <div
    bind:this={panel}
    role="dialog"
    aria-modal="true"
    aria-labelledby={heading ? titleId : undefined}
    aria-label={heading ? undefined : label}
    tabindex="-1"
    transition:slide|global
    {onfocusout}
    class={css({
      position: "absolute",
      left: "0",
      right: "0",
      bottom: "0",
      top: "112px",
      display: "flex",
      flexDirection: "column",
      minH: "0",
      bg: "surface",
      color: "text.primary",
      fontFamily: "schibsted",
      borderTopRadius: "20px",
      boxShadow: "0 -12px 40px -12px rgba(24,24,27,.35)",
      outline: "none",
      md: {
        left: "auto",
        top: "0",
        w: "460px",
        borderRadius: "0",
        borderLeftWidth: "1px",
        borderColor: "border",
        boxShadow: "-20px 0 50px -20px rgba(24,24,27,.4)",
      },
    })}
  >
    <div
      aria-hidden="true"
      class={css({
        w: "40px",
        h: "5px",
        rounded: "3px",
        bg: "zinc.300",
        position: "absolute",
        top: "8px",
        left: "calc(50% - 20px)",
        _dark: { bg: "zinc.700" },
        md: { display: "none" },
      })}
    ></div>

    <div
      class={css({
        display: "flex",
        alignItems: "center",
        justifyContent: heading ? "space-between" : "flex-end",
        flexShrink: "0",
        h: "52px",
        pl: "20px",
        pr: "8px",
        pt: "8px",
        md: {
          h: heading ? "72px" : "64px",
          pl: "28px",
          pr: "16px",
          pt: "0",
          borderBottomWidth: heading ? "1px" : "0",
          borderColor: "border.hairline",
        },
      })}
    >
      {#if heading}
        <h2
          id={titleId}
          class={css({
            textStyle: "type.h2",
            color: "text.primary",
            md: { fontSize: "20px" },
          })}
        >
          {label}
        </h2>
      {/if}
      <button
        type="button"
        aria-label="Close"
        onclick={onclose}
        class={cx(focusRing, ghostIconButton)}
      >
        <IconX aria-hidden="true" class={css({ w: "20px", h: "20px" })} />
      </button>
    </div>

    {#if nav}
      {@render nav()}
    {/if}

    <div
      class={css({
        position: "relative",
        flex: "1",
        minH: "0",
        display: "flex",
        flexDirection: "column",
      })}
    >
      <div
        bind:this={scroller}
        class={css({
          flex: "1",
          minH: "0",
          overflowY: "auto",
          overscrollBehavior: "contain",
          scrollbarWidth: "thin",
          px: "20px",
          pt: "16px",
          pb: "56px",
          md: { px: "28px", pt: "24px" },
        })}
      >
        {@render children()}
      </div>
      <div
        aria-hidden="true"
        class={css({
          position: "absolute",
          left: "0",
          right: "0",
          bottom: "0",
          h: "48px",
          pointerEvents: "none",
          background:
            "linear-gradient(to bottom, transparent, {colors.surface})",
        })}
      ></div>
    </div>

    {#if footer}
      <div
        class={css({
          display: footerMobile ? "flex" : "none",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexShrink: "0",
          minH: "64px",
          px: "20px",
          pb: "env(safe-area-inset-bottom)",
          borderTopWidth: "1px",
          borderColor: "border.hairline",
          md: { display: "flex", h: "72px", px: "28px", pb: "0" },
        })}
      >
        {@render footer()}
      </div>
    {/if}
  </div>
</div>
