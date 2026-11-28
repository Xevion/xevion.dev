<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";
  import TerminalCast from "./TerminalCast.svelte";

  // The accent-tinted cover. A CLI project's terminal cast sits inside it;
  // every other project shows the dotted field and monogram alone. It carries
  // the shared view-transition name the home page card morphs into.
  interface Props {
    project: ApiProjectDetail;
  }

  let { project }: Props = $props();

  const monogram = $derived(project.name.charAt(0).toLowerCase());
  const cast = $derived(project.terminalCast);
</script>

<div
  class={cx(
    css({
      position: "relative",
      overflow: "hidden",
      display: "flex",
      alignItems: "center",
      minH: { base: "132px", md: "200px" },
      mx: { base: "-20px", md: "0" },
      mt: { base: "24px", md: "36px" },
      borderTopWidth: "1px",
      borderBottomWidth: "1px",
      borderLeftWidth: { base: "0", md: "1px" },
      borderRightWidth: { base: "0", md: "1px" },
      borderColor: "border.hairline",
      rounded: { base: "0", md: "12px" },
      bg: "color-mix(in srgb, var(--accent) 7%, var(--colors-surface))",
      backgroundImage:
        "radial-gradient(circle, var(--accent) 2.3px, transparent 2.8px), radial-gradient(circle, {colors.zinc.300} 1.3px, transparent 1.7px)",
      backgroundSize: {
        base: "36px 36px, 13px 13px",
        md: "44px 44px, 15px 15px",
      },
      backgroundPosition: { base: "10px 8px, 0 0", md: "14px 10px, 0 0" },
      _dark: {
        backgroundImage:
          "radial-gradient(circle, var(--accent) 2.3px, transparent 2.8px), radial-gradient(circle, {colors.zinc.700} 1.3px, transparent 1.7px)",
      },
    }),
    cast && css({ p: { base: "16px", md: "32px" } }),
  )}
  style="view-transition-name: project-cover"
>
  <span
    aria-hidden="true"
    class={css({
      position: "absolute",
      left: { base: "18px", md: "32px" },
      bottom: { base: "-36px", md: "-48px" },
      fontSize: { base: "180px", md: "260px" },
      lineHeight: "1",
      fontWeight: "800",
      letterSpacing: "-0.035em",
      color: "var(--accent)",
      opacity: "0.13",
      pointerEvents: "none",
      userSelect: "none",
    })}>{monogram}</span
  >
  {#if cast}
    <div
      class={css({
        position: "relative",
        w: "full",
        maxW: "720px",
        mx: "auto",
      })}
    >
      <TerminalCast {cast} title="{project.name} - demo" />
    </div>
  {/if}
</div>
