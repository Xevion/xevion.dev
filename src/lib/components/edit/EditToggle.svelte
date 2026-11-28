<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";

  function toggle() {
    if (
      editing.on &&
      editing.bar?.dirty &&
      !confirm("Discard unsaved changes?")
    ) {
      return;
    }
    editing.set(!editing.on);
  }
</script>

<button
  type="button"
  role="switch"
  aria-checked={editing.on}
  onclick={toggle}
  class={cx(
    focusRing,
    css({
      display: "inline-flex",
      alignItems: "center",
      gap: "10px",
      h: "44px",
      pl: "10px",
      pr: "14px",
      rounded: "full",
      borderWidth: "1px",
      borderColor: "border",
      bg: "surface",
      color: "text.primary",
      fontFamily: "schibsted",
      textStyle: "type.ui",
      fontWeight: "600",
      whiteSpace: "nowrap",
      cursor: "pointer",
      transition:
        "background-color {durations.fast} {easings.standard}, border-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
      _active: { transform: "scale(.98)" },
      _motionReduce: { transition: "none", _active: { transform: "none" } },
      md: { h: "40px" },
    }),
    editing.on &&
      css({
        bg: "zinc.900",
        borderColor: "zinc.900",
        color: "white",
        _dark: { bg: "zinc.100", borderColor: "zinc.100", color: "zinc.900" },
      }),
  )}
>
  <span
    aria-hidden="true"
    class={cx(
      css({
        position: "relative",
        w: "30px",
        h: "18px",
        flexShrink: "0",
        rounded: "full",
        bg: "zinc.300",
        transition: "background-color {durations.fast} {easings.standard}",
        _motionReduce: { transition: "none", _after: { transition: "none" } },
        _dark: { bg: "zinc.600" },
        _after: {
          content: '""',
          position: "absolute",
          top: "3px",
          left: "3px",
          w: "12px",
          h: "12px",
          rounded: "full",
          bg: "white",
          transition: "transform {durations.fast} {easings.standard}",
        },
      }),
      editing.on &&
        css({
          bg: "emerald.500",
          _dark: { bg: "emerald.500" },
          _after: { transform: "translateX(12px)" },
        }),
    )}
  ></span>
  Editing
</button>
