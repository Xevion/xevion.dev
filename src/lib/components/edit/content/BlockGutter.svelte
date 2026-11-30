<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import IconPlus from "~icons/lucide/plus";
  import IconGrip from "~icons/lucide/grip-vertical";

  interface Props {
    oninsert: () => void;
    onmenu: (anchor: HTMLElement) => void;
  }

  let { oninsert, onmenu }: Props = $props();

  let grip = $state<HTMLElement>();

  // The drag handle's own element is draggable, and Firefox will not start a drag
  // from a <button> inside one, so these are role=button divs.
  function activate(event: KeyboardEvent, run: () => void) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    run();
  }

  const handle = css({
    display: "grid",
    placeItems: "center",
    h: "26px",
    rounded: "6px",
    color: "text.tertiary",
    cursor: "pointer",
    transition:
      "background-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}",
    _motionReduce: { transition: "none" },
    _hover: {
      bg: "bg.secondary",
      color: "text.primary",
      _dark: { bg: "zinc.800" },
    },
  });
</script>

<div
  class={css({
    display: "flex",
    gap: "2px",
    "@media (pointer: coarse), (max-width: 767px)": { display: "none" },
  })}
>
  <div
    role="button"
    tabindex="0"
    aria-label="Insert block below"
    onclick={oninsert}
    onkeydown={(event) => activate(event, oninsert)}
    class={cx(focusRing, handle, css({ w: "26px" }))}
  >
    <IconPlus aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
  </div>
  <div
    bind:this={grip}
    role="button"
    tabindex="0"
    aria-label="Drag to move block, or click for its menu"
    onclick={() => grip && onmenu(grip)}
    onkeydown={(event) => activate(event, () => grip && onmenu(grip))}
    class={cx(
      focusRing,
      handle,
      css({
        w: "22px",
        cursor: "grab",
        bg: "bg.secondary",
        _dark: { bg: "zinc.800" },
      }),
    )}
  >
    <IconGrip aria-hidden="true" class={css({ w: "14px", h: "16px" })} />
  </div>
</div>
