<script lang="ts">
  import { css } from "#styled-system/css";

  interface Props {
    /** `card` is the large featured fallback; `thumb` is the small row tile. */
    variant: "card" | "thumb";
    /** First character of the project name, drawn large behind the dots. */
    monogram?: string;
  }

  let { variant, monogram }: Props = $props();
</script>

{#if variant === "card"}
  <div
    class={css({
      position: "absolute",
      inset: "0",
      backgroundImage:
        "radial-gradient(circle, var(--accent) 2.2px, transparent 2.7px), radial-gradient(circle, #d4d4d8 1.3px, transparent 1.7px)",
      backgroundSize: "36px 36px, 13px 13px",
      backgroundPosition: "10px 8px, 0 0",
      _dark: {
        backgroundImage:
          "radial-gradient(circle, var(--accent) 2.2px, transparent 2.7px), radial-gradient(circle, #3f3f46 1.3px, transparent 1.7px)",
      },
      md: {
        backgroundSize: "40px 40px, 14px 14px",
        backgroundPosition: "12px 8px, 0 0",
      },
    })}
  ></div>
  {#if monogram}
    <div
      aria-hidden="true"
      class={css({
        position: "absolute",
        left: "16px",
        bottom: "-18px",
        fontSize: "140px",
        lineHeight: "1",
        fontWeight: "800",
        letterSpacing: "-0.035em",
        color: "var(--accent)",
        opacity: "0.15",
        userSelect: "none",
        md: { left: "24px", bottom: "-24px", fontSize: "200px" },
      })}
    >
      {monogram}
    </div>
  {/if}
{:else}
  <div
    class={css({
      position: "absolute",
      inset: "0",
      backgroundImage:
        "radial-gradient(circle, var(--accent) 1.9px, transparent 2.3px)",
      backgroundSize: "10px 10px",
      backgroundPosition: "1px 1px",
    })}
  ></div>
{/if}
