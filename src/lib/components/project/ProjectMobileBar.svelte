<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import IconGithub from "~icons/simple-icons/github";
  import IconExternal from "~icons/lucide/arrow-up-right";
  import IconChevronUp from "~icons/lucide/chevron-up";

  // Floating bottom bar for narrow screens: opens the contents sheet and links
  // out. `hidden` slides it away once the end of the page is on screen, so it
  // never sits over the last lines or the footer.
  interface Props {
    hasToc: boolean;
    repoUrl: string | null;
    demoUrl?: string;
    hidden?: boolean;
    onContents: () => void;
    onLink?: (url: string) => void;
  }

  let {
    hasToc,
    repoUrl,
    demoUrl,
    hidden = false,
    onContents,
    onLink,
  }: Props = $props();

  const iconButton = css({
    display: "grid",
    placeItems: "center",
    w: "48px",
    h: "48px",
    flexShrink: "0",
    rounded: "12px",
    textDecoration: "none",
    cursor: "pointer",
    transition: "transform {durations.fast} {easings.standard}",
    _active: { transform: "scale(0.94)" },
    _motionReduce: { transition: "none", _active: { transform: "none" } },
  });
</script>

<div
  class={css({
    display: { base: "flex", md: "none" },
    justifyContent: "flex-end",
    position: "fixed",
    left: "12px",
    right: "12px",
    bottom: "calc(12px + env(safe-area-inset-bottom))",
    zIndex: "40",
    pointerEvents: "none",
    transition:
      "transform {durations.base} {easings.standard}, opacity {durations.base} {easings.standard}, visibility {durations.base}",
    _motionReduce: { transition: "none" },
  })}
  style={hidden
    ? "transform: translateY(calc(100% + 24px)); opacity: 0; visibility: hidden"
    : undefined}
>
  <nav
    aria-label="Page"
    class={cx(
      css({
        display: "flex",
        gap: "8px",
        p: "6px",
        rounded: "16px",
        borderWidth: "1px",
        borderColor: "border",
        bg: "color-mix(in srgb, var(--colors-surface) 97%, transparent)",
        boxShadow: "0 14px 34px -14px rgba(24,24,27,.35)",
        pointerEvents: "auto",
      }),
      hasToc && css({ w: "full" }),
    )}
  >
    {#if hasToc}
      <button
        type="button"
        aria-haspopup="dialog"
        onclick={onContents}
        class={css({
          flex: "1",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          h: "48px",
          px: "16px",
          rounded: "12px",
          border: "none",
          bg: "surface.secondary",
          color: "text.primary",
          textStyle: "type.ui",
          fontWeight: "500",
          cursor: "pointer",
          transition: "transform {durations.fast} {easings.standard}",
          _active: { transform: "scale(0.98)" },
          _motionReduce: { transition: "none", _active: { transform: "none" } },
        })}
      >
        Contents
        <IconChevronUp class={css({ w: "16px", h: "16px" })} />
      </button>
    {/if}
    {#if demoUrl}
      <a
        href={demoUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Live demo"
        onclick={() => onLink?.(demoUrl)}
        class={cx(
          iconButton,
          css({ bg: "surface.secondary", color: "text.primary" }),
        )}
      >
        <IconExternal class={css({ w: "20px", h: "20px" })} />
      </a>
    {/if}
    {#if repoUrl}
      <a
        href={repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View on GitHub"
        onclick={() => onLink?.(repoUrl)}
        class={cx(
          iconButton,
          css({
            bg: "zinc.900",
            color: "white",
            _dark: { bg: "zinc.100", color: "zinc.900" },
          }),
        )}
      >
        <IconGithub class={css({ w: "20px", h: "20px" })} />
      </a>
    {/if}
  </nav>
</div>
