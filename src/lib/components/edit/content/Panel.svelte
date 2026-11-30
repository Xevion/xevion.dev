<script lang="ts">
  import {
    autoUpdate,
    computePosition,
    flip,
    offset,
    shift,
    size,
    type Placement,
    type VirtualElement,
  } from "@floating-ui/dom";
  import type { Snippet } from "svelte";
  import { cx } from "#styled-system/css";
  import { panelClass } from "#lib/components/edit/content/styles.ts";
  import { visibleRect } from "#lib/edit/content/viewport.svelte.ts";

  interface Props {
    anchor: Element | VirtualElement;
    label: string;
    placement?: Placement;
    gap?: number;
    /** Changes whenever a virtual anchor may have moved without scrolling or resizing. */
    revision?: number;
    onclose?: (reason: "escape" | "outside") => void;
    class?: string;
    children: Snippet;
  }

  let {
    anchor,
    label,
    placement = "bottom-start",
    gap = 8,
    revision,
    onclose,
    class: className,
    children,
  }: Props = $props();

  let panel = $state<HTMLElement>();
  let reposition: (() => void) | undefined;

  $effect(() => {
    const floating = panel;
    const reference = anchor;
    if (!floating) return;
    floating.showPopover();
    const place = () => {
      const rootBoundary = visibleRect();
      void computePosition(reference, floating, {
        strategy: "fixed",
        placement,
        middleware: [
          offset(gap),
          flip({ rootBoundary }),
          shift({ padding: 8, rootBoundary }),
          size({
            rootBoundary,
            padding: 8,
            apply: ({ availableHeight }) =>
              floating.style.setProperty(
                "--panel-max",
                `${Math.max(160, Math.floor(availableHeight))}px`,
              ),
          }),
        ],
      }).then(({ x, y }) => {
        floating.style.left = `${x}px`;
        floating.style.top = `${y}px`;
      });
    };
    reposition = place;
    const stop = autoUpdate(reference, floating, place);
    return () => {
      reposition = undefined;
      stop();
      if (floating.matches(":popover-open")) floating.hidePopover();
    };
  });

  $effect(() => {
    void revision;
    reposition?.();
  });

  $effect(() => {
    if (!onclose) return;
    const close = onclose;
    const ref = anchor instanceof Element ? anchor : null;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panel?.contains(target) || ref?.contains(target)) return;
      close("outside");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close("escape");
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  });
</script>

<div
  bind:this={panel}
  popover="manual"
  role="dialog"
  aria-label={label}
  class={cx(panelClass, className)}
>
  {@render children()}
</div>
