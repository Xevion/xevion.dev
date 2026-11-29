<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import {
    dimWhenDisabled,
    primaryButton,
    unsavedDot,
    unsavedLabel,
  } from "#lib/components/edit/styles.ts";
  import { openDrawer } from "#lib/edit/drawer.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import IconSliders from "~icons/lucide/sliders-horizontal";

  // The page clears the bar while this block is still mounted, so reads must tolerate null.
  const bar = $derived(editing.bar);
</script>

{#if bar}
  <div
    class={css({
      display: "none",
      alignItems: "center",
      gap: "4px",
      pr: "6px",
      mr: "2px",
      borderRightWidth: "1px",
      borderColor: "border",
      md: { display: "flex" },
    })}
  >
    {#if bar?.dirty}
      <span class={unsavedLabel}>
        <span aria-hidden="true" class={unsavedDot}></span>
        Unsaved
      </span>
    {/if}
    <button
      type="button"
      disabled={!bar?.dirty || bar?.saving}
      onclick={() => bar?.discard()}
      class={cx(focusRing, ghostButton, dimWhenDisabled)}
    >
      Discard
    </button>
    <button
      type="button"
      disabled={!bar?.dirty || bar?.saving}
      onclick={() => bar?.save()}
      class={cx(focusRing, primaryButton)}
    >
      {bar?.saving ? "Saving" : "Save"}
    </button>
  </div>
  <button
    type="button"
    onclick={() => openDrawer({ kind: "project" })}
    aria-label="Project settings"
    class={cx(
      focusRing,
      css({
        display: "none",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        w: "40px",
        h: "40px",
        rounded: "8px",
        borderWidth: "1px",
        borderColor: "border",
        bg: "surface",
        color: "text.primary",
        fontFamily: "schibsted",
        textStyle: "type.ui",
        fontWeight: "500",
        whiteSpace: "nowrap",
        textDecoration: "none",
        cursor: "pointer",
        transition: "background-color {durations.fast} {easings.standard}",
        _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
        _motionReduce: { transition: "none" },
        md: { display: "inline-flex" },
        lg: { w: "auto", px: "14px" },
      }),
    )}
  >
    <IconSliders aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
    <span class={css({ display: "none", lg: { display: "inline" } })}
      >Project settings</span
    >
  </button>
{/if}
