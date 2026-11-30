<script lang="ts">
  import { SvelteMap } from "svelte/reactivity";
  import { fade } from "svelte/transition";
  import { css } from "#styled-system/css";
  import {
    DURATION_FAST,
    motionMs,
    prefersReducedMotion,
  } from "#lib/motion.ts";
  import { lockPageScroll } from "#lib/scroll-lock.ts";
  import {
    FIT,
    panBy,
    pinchView,
    settleView,
    stepScale,
    toggleZoom,
    wheelScale,
    zoomAbout,
    type Point,
    type View,
  } from "#lib/zoom.ts";
  import type { ApiProjectMedia } from "#lib/bindings/index.ts";
  import { naturalAspect } from "#lib/media-display.ts";
  import MediaPlayer from "./MediaPlayer.svelte";
  import IconClose from "~icons/lucide/x";
  import IconPrev from "~icons/lucide/chevron-left";
  import IconNext from "~icons/lucide/chevron-right";

  // Full-screen media viewer built on a native <dialog> opened with showModal():
  // it renders in the browser top layer, so it escapes any ancestor stacking
  // context (the theme toggle no longer sits over the close button) and gets a
  // focus trap, Esc-to-close, and an inert background for free. ←/→ navigate.
  // Page scroll is locked while open. On an image the wheel and pinch zoom about the pointer
  // and a drag pans; the wheel does nothing on a video.
  interface Props {
    media: ApiProjectMedia[];
    index: number;
    open: boolean;
    onClose: () => void;
  }

  let { media, index = $bindable(0), open, onClose }: Props = $props();

  let dialog = $state<HTMLDialogElement | null>(null);
  // Nothing inside the dialog loads until it has been opened once.
  let opened = $state(false);

  const KEY_PAN_PX = 80;
  const SWIPE_PX = 60;

  let view = $state<View>(FIT);
  let panning = $state(false);
  let stage = $state<HTMLElement>();

  const pointers = new SvelteMap<number, Point>();
  let grab: { at: Point; view: View } | null = null;
  let pinch: { view: View; mid: Point; dist: number } | null = null;
  let swipeFrom: Point | null = null;
  let dragged = false;

  const current = $derived(media[index]);
  const imageUrl = $derived(
    current?.variants.full?.url ??
      current?.variants.original?.url ??
      current?.variants.medium?.url ??
      current?.variants.thumb?.url ??
      null,
  );
  const videoAspect = $derived(
    Math.min(3, Math.max(0.4, (current && naturalAspect(current)) || 16 / 9)),
  );
  const isImage = $derived(
    !!imageUrl && !(current?.mediaType === "video" && current.variants.video),
  );
  const zoomed = $derived(view.scale > 1);
  const label = $derived(current?.metadata?.label ?? null);
  const caption = $derived(current?.metadata?.caption ?? null);

  function prev() {
    index = (index - 1 + media.length) % media.length;
  }
  function next() {
    index = (index + 1) % media.length;
  }

  function metrics() {
    if (!dialog || !stage) return null;
    const box = stage.getBoundingClientRect();
    return {
      viewport: { w: dialog.clientWidth, h: dialog.clientHeight },
      content: { w: stage.offsetWidth, h: stage.offsetHeight },
      centre: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    };
  }

  function relative(point: Point, centre: Point): Point {
    return { x: point.x - centre.x, y: point.y - centre.y };
  }

  function zoomBy(scale: number, at: Point = { x: 0, y: 0 }) {
    const m = metrics();
    if (m) view = zoomAbout(view, scale, at, m.viewport, m.content);
  }

  function onKey(e: KeyboardEvent) {
    if (isImage && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        return zoomBy(stepScale(view.scale, 1));
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        return zoomBy(stepScale(view.scale, -1));
      }
      if (e.key === "0") {
        e.preventDefault();
        view = FIT;
        return;
      }
      const pan: Record<string, [number, number]> = {
        ArrowLeft: [KEY_PAN_PX, 0],
        ArrowRight: [-KEY_PAN_PX, 0],
        ArrowUp: [0, KEY_PAN_PX],
        ArrowDown: [0, -KEY_PAN_PX],
      };
      const step = pan[e.key];
      const m = metrics();
      if (zoomed && step && m) {
        e.preventDefault();
        view = settleView(
          panBy(view, step[0], step[1], m.viewport, m.content),
          m.viewport,
          m.content,
        );
        return;
      }
    }
    if (e.key === "ArrowLeft") prev();
    else if (e.key === "ArrowRight") next();
    // Esc is handled natively: it fires `cancel` → `close`.
  }

  function onWheel(e: WheelEvent) {
    // Always swallowed so the page behind never scrolls; only an image zooms.
    e.preventDefault();
    const m = metrics();
    if (!isImage || !m) return;
    const scale = wheelScale(view.scale, e.deltaY, e.deltaMode, e.ctrlKey);
    view = zoomAbout(
      view,
      scale,
      relative({ x: e.clientX, y: e.clientY }, m.centre),
      m.viewport,
      m.content,
    );
  }

  function beginGesture(m: NonNullable<ReturnType<typeof metrics>>) {
    const [a, b] = [...pointers.values()];
    if (a && b) {
      pinch = {
        view,
        mid: relative({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, m.centre),
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      };
      grab = null;
    } else if (a) {
      grab = { at: a, view };
      pinch = null;
    }
    panning = pointers.size > 0 && (zoomed || pointers.size > 1);
  }

  function onPointerDown(e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const m = metrics();
    if (!m) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    swipeFrom =
      pointers.size === 1 && e.pointerType === "touch"
        ? { x: e.clientX, y: e.clientY }
        : null;
    beginGesture(m);
  }

  function onPointerMove(e: PointerEvent) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = metrics();
    if (!m) return;
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      view = pinchView(
        pinch,
        {
          mid: relative({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, m.centre),
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        },
        m.viewport,
        m.content,
      );
      dragged = true;
    } else if (grab && zoomed) {
      dragged = true;
      view = panBy(
        grab.view,
        e.clientX - grab.at.x,
        e.clientY - grab.at.y,
        m.viewport,
        m.content,
      );
    }
  }

  function onPointerEnd(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (swipeFrom && e.type === "pointerup" && !zoomed) {
      const dx = e.clientX - swipeFrom.x;
      const dy = e.clientY - swipeFrom.y;
      if (
        media.length > 1 &&
        Math.abs(dx) > SWIPE_PX &&
        Math.abs(dx) > Math.abs(dy)
      ) {
        if (dx < 0) next();
        else prev();
      }
    }
    swipeFrom = null;
    const m = metrics();
    if (!m) {
      panning = false;
      return;
    }
    if (pointers.size === 0 && dragged) {
      view = settleView(view, m.viewport, m.content);
    }
    if (pointers.size === 0) dragged = false;
    beginGesture(m);
  }

  function onDoubleClick(e: MouseEvent) {
    const m = metrics();
    if (!m) return;
    view = toggleZoom(
      view,
      relative({ x: e.clientX, y: e.clientY }, m.centre),
      m.viewport,
      m.content,
    );
  }

  // Drive the dialog from `open`. Keeping the element mounted (rather than
  // {#if}-toggling it) lets the CSS open/close transitions play out.
  $effect(() => {
    const d = dialog;
    if (!d) return;
    if (open) opened = true;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  });

  // The wheel must be non-passive to be cancelled, which a Svelte handler attribute is not.
  $effect(() => {
    const d = dialog;
    if (!d) return;
    d.addEventListener("wheel", onWheel, { passive: false });
    return () => d.removeEventListener("wheel", onWheel);
  });

  $effect(() => {
    if (!open) return;
    return lockPageScroll();
  });

  // Zoom belongs to one item: switching or closing starts the next from fit.
  $effect(() => {
    void index;
    void open;
    view = FIT;
    pointers.clear();
    grab = pinch = swipeFrom = null;
    panning = false;
  });

  const navBtn = css({
    zIndex: "1",
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    display: "grid",
    placeItems: "center",
    w: "44px",
    h: "44px",
    rounded: "full",
    bg: "overlay.control",
    color: "white",
    border: "none",
    cursor: "pointer",
    transition:
      "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
    _hover: { bg: "overlay.controlHover" },
    _active: { transform: "translateY(-50%) scale(0.94)" },
    _motionReduce: {
      transition: "none",
      _active: { transform: "translateY(-50%)" },
    },
  });
</script>

<dialog
  bind:this={dialog}
  class="rd-lightbox"
  aria-label={label ?? "Media viewer"}
  onclose={onClose}
  onkeydown={onKey}
  onclick={(e) => {
    if (e.target === dialog) onClose();
  }}
>
  {#if current && opened}
    <button
      type="button"
      onclick={onClose}
      aria-label="Close"
      class={css({
        zIndex: "1",
        position: "absolute",
        top: "20px",
        right: "20px",
        display: "grid",
        placeItems: "center",
        w: "44px",
        h: "44px",
        rounded: "full",
        bg: "overlay.control",
        color: "white",
        border: "none",
        cursor: "pointer",
        transition:
          "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
        _hover: { bg: "overlay.controlHover" },
        _active: { transform: "scale(0.94)" },
        _motionReduce: { transition: "none", _active: { transform: "none" } },
      })}
    >
      <IconClose class={css({ w: "20px", h: "20px" })} />
    </button>

    {#if media.length > 1}
      <button
        type="button"
        class={navBtn}
        style="left: 20px"
        aria-label="Previous"
        onclick={prev}
      >
        <IconPrev class={css({ w: "22px", h: "22px" })} />
      </button>
      <button
        type="button"
        class={navBtn}
        style="right: 20px"
        aria-label="Next"
        onclick={next}
      >
        <IconNext class={css({ w: "22px", h: "22px" })} />
      </button>
    {/if}

    {#if zoomed}
      <button
        type="button"
        onclick={() => (view = FIT)}
        aria-label="Reset zoom"
        class={css({
          zIndex: "1",
          position: "absolute",
          top: "20px",
          left: "20px",
          h: "44px",
          px: "16px",
          rounded: "full",
          bg: "overlay.control",
          color: "white",
          border: "none",
          cursor: "pointer",
          textStyle: "type.small",
          fontVariantNumeric: "tabular-nums",
          _hover: { bg: "overlay.controlHover" },
        })}
      >
        {Math.round(view.scale * 100)}%
      </button>
    {/if}

    {#key index}
      <figure
        in:fade={{ duration: motionMs(DURATION_FAST) }}
        class={css({
          m: "0",
          maxW: "min(1100px, 100%)",
          maxH: "82vh",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          alignItems: "center",
        })}
      >
        {#if current.mediaType === "video" && current.variants.video}
          <div
            class={css({
              position: "relative",
              rounded: "8px",
              overflow: "hidden",
            })}
            style:aspect-ratio={videoAspect}
            style:width="min(1100px, calc(100vw - 80px), calc(78vh * {videoAspect}))"
          >
            <MediaPlayer
              variant="lightbox"
              active={open}
              src={current.variants.video.url}
              poster={current.variants.poster?.url ??
                current.variants.thumb?.url}
              label={label ?? "video"}
              duration={current.metadata?.duration ??
                current.variants.video.duration}
              hasAudio={current.metadata?.hasAudio}
            />
          </div>
        {:else if imageUrl}
          <div bind:this={stage} class={css({ position: "relative" })}>
            <div
              role="presentation"
              onpointerdown={onPointerDown}
              onpointermove={onPointerMove}
              onpointerup={onPointerEnd}
              onpointercancel={onPointerEnd}
              ondblclick={onDoubleClick}
              style:transform="translate({view.x}px, {view.y}px) scale({view.scale})"
              style:transition={panning || prefersReducedMotion()
                ? "none"
                : "transform var(--durations-fast) var(--easings-standard)"}
              style:cursor={zoomed
                ? panning
                  ? "grabbing"
                  : "grab"
                : undefined}
              class={css({ touchAction: "none", willChange: "transform" })}
            >
              <img
                src={imageUrl}
                alt={current.metadata?.altText ?? label ?? ""}
                draggable="false"
                class={css({
                  maxW: "full",
                  maxH: "78vh",
                  rounded: "8px",
                  display: "block",
                  objectFit: "contain",
                  userSelect: "none",
                })}
              />
            </div>
          </div>
        {/if}
        {#if label || caption}
          <figcaption
            class={css({
              fontFamily: "schibsted",
              fontSize: "13px",
              color: "zinc.300",
              textAlign: "center",
              maxW: "640px",
            })}
          >
            {#if label}<b class={css({ color: "white", fontWeight: "600" })}
                >{label}.</b
              >{/if}
            {caption}
          </figcaption>
        {/if}
      </figure>
    {/key}
  {/if}
</dialog>

<style>
  /* `:global` so Svelte's CSS pruning doesn't drop the `[open]` / `::backdrop`
     state selectors (no static markup matches them). The dialog class itself is
     unique to this component, so this stays effectively scoped. */
  :global(dialog.rd-lightbox) {
    margin: auto;
    width: 100%;
    height: 100%;
    max-width: 100vw;
    max-height: 100vh;
    padding: 40px;
    overflow: hidden;
    overscroll-behavior: contain;
    touch-action: none;
    border: none;
    background: transparent;
    opacity: 0;
    transform: scale(0.97);
    transition:
      opacity var(--durations-base) var(--easings-standard),
      transform var(--durations-base) var(--easings-standard),
      overlay var(--durations-base) var(--easings-standard) allow-discrete,
      display var(--durations-base) var(--easings-standard) allow-discrete;
  }
  :global(dialog.rd-lightbox[open]) {
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 1;
    transform: scale(1);
  }
  @starting-style {
    :global(dialog.rd-lightbox[open]) {
      opacity: 0;
      transform: scale(0.97);
    }
  }
  :global(dialog.rd-lightbox::backdrop) {
    background: rgba(9, 9, 11, 0.9);
    opacity: 0;
    transition:
      opacity var(--durations-base) var(--easings-standard),
      overlay var(--durations-base) var(--easings-standard) allow-discrete,
      display var(--durations-base) var(--easings-standard) allow-discrete;
  }
  :global(dialog.rd-lightbox[open]::backdrop) {
    opacity: 1;
  }
  @starting-style {
    :global(dialog.rd-lightbox[open]::backdrop) {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(dialog.rd-lightbox),
    :global(dialog.rd-lightbox::backdrop) {
      transition: none;
    }
  }
</style>
