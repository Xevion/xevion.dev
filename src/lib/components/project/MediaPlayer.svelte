<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import {
    audioFromProbe,
    formatClock,
    shouldLoop,
  } from "#lib/media-display.ts";
  import IconPlay from "~icons/lucide/play";
  import IconPause from "~icons/lucide/pause";
  import IconVolumeOn from "~icons/lucide/volume-2";
  import IconVolumeOff from "~icons/lucide/volume-x";
  import IconExpand from "~icons/lucide/maximize-2";

  // The one video player: poster first, minimal controls on hover, focus or tap. A tile plays
  // muted while on screen (unless motion is reduced); the lightbox plays with sound on open.
  interface Props {
    src: string;
    poster?: string;
    label?: string;
    /** Seconds, from the stored metadata, so the clock and loop rule hold before the file loads. */
    duration?: number;
    /** From the stored metadata; undefined means not yet measured. */
    hasAudio?: boolean;
    variant?: "tile" | "lightbox";
    /** Lightbox only: whether the dialog is showing. */
    active?: boolean;
    onOpen?: () => void;
  }

  let {
    src,
    poster,
    label = "video",
    duration,
    hasAudio,
    variant = "tile",
    active = true,
    onOpen,
  }: Props = $props();

  const tile = $derived(variant === "tile");

  let root = $state<HTMLElement>();
  let video = $state<HTMLVideoElement>();
  let track = $state<HTMLElement>();

  let paused = $state(true);
  let ended = $state(false);
  let time = $state(0);
  let videoDuration = $state(0);
  // svelte-ignore state_referenced_locally
  let muted = $state(variant === "tile" || hasAudio === false);
  let ready = $state(false);
  let probed = $state<boolean | undefined>();
  let reduced = $state(false);
  let onscreen = $state(false);
  let userPaused = $state(false);
  let blocked = $state(false);
  let stalled = $state(false);
  let awake = $state(false);
  let scrubbing = $state(false);

  const length = $derived(
    Number.isFinite(videoDuration) && videoDuration > 0
      ? videoDuration
      : (duration ?? 0),
  );
  const audio = $derived(hasAudio ?? probed);
  const loop = $derived(shouldLoop(length));
  const fraction = $derived(length > 0 ? Math.min(1, time / length) : 0);
  // Controls stay up whenever the video is idle for a reason the viewer can see and act on.
  const attention = $derived(
    paused && ((tile && reduced) || userPaused || ended || blocked),
  );

  let wakeTimer: ReturnType<typeof setTimeout> | undefined;
  let stallTimer: ReturnType<typeof setTimeout> | undefined;

  function wake() {
    awake = true;
    clearTimeout(wakeTimer);
    wakeTimer = setTimeout(() => (awake = false), 2500);
  }

  function play() {
    void video?.play().then(
      () => (blocked = false),
      () => (blocked = true),
    );
  }

  function toggle() {
    if (!video) return;
    if (video.paused) {
      userPaused = false;
      play();
    } else {
      userPaused = true;
      video.pause();
    }
  }

  function seekTo(seconds: number) {
    if (length > 0) time = Math.min(length, Math.max(0, seconds));
  }

  function seekFromPointer(event: PointerEvent) {
    if (!track) return;
    const box = track.getBoundingClientRect();
    seekTo(((event.clientX - box.left) / box.width) * length);
  }

  function onTrackKey(event: KeyboardEvent) {
    const steps: Record<string, () => void> = {
      ArrowLeft: () => seekTo(time - 5),
      ArrowRight: () => seekTo(time + 5),
      PageDown: () => seekTo(time - length / 10),
      PageUp: () => seekTo(time + length / 10),
      Home: () => seekTo(0),
      End: () => seekTo(length),
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    // The lightbox pages on the arrow keys, so a handled seek must not reach it.
    event.stopPropagation();
    step();
  }

  function onStall() {
    clearTimeout(stallTimer);
    stallTimer = setTimeout(() => (stalled = true), 500);
  }

  function onUnstall() {
    clearTimeout(stallTimer);
    stalled = false;
  }

  $effect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced = query.matches;
    const onChange = () => (reduced = query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  });

  $effect(() => {
    const el = root;
    if (!el) return;
    const events = ["pointermove", "pointerdown", "keydown"] as const;
    for (const name of events) el.addEventListener(name, wake);
    return () => {
      for (const name of events) el.removeEventListener(name, wake);
    };
  });

  $effect(() => {
    if (!tile || !root) return;
    const io = new IntersectionObserver(
      ([entry]) => (onscreen = entry.isIntersecting),
      { threshold: 0.4 },
    );
    io.observe(root);
    return () => io.disconnect();
  });

  $effect(() => {
    if (!tile || !video) return;
    if (onscreen && !reduced && !userPaused) play();
    else if (!onscreen) video.pause();
  });

  $effect(() => {
    if (tile || !video) return;
    if (!active) {
      video.pause();
      return;
    }
    video.currentTime = 0;
    video.muted = hasAudio === false;
    muted = video.muted;
    // Opening the lightbox is a gesture, so sound is normally allowed; fall back to muted if not.
    void video.play().catch(() => {
      muted = true;
      play();
    });
  });

  // Metadata can arrive before hydration attaches onloadedmetadata.
  $effect(() => {
    if (video && video.readyState >= 1) ready = true;
  });

  $effect(() => {
    if (hasAudio !== undefined || probed !== undefined || !video || !ready) {
      return;
    }
    const v = video as HTMLVideoElement & {
      mozHasAudio?: boolean;
      webkitAudioDecodedByteCount?: number;
      audioTracks?: { length: number };
    };
    probed = audioFromProbe({
      mozHasAudio: v.mozHasAudio,
      audioTrackCount: v.audioTracks?.length,
      decodedBytes: v.webkitAudioDecodedByteCount,
      playedSec: time,
    });
  });

  $effect(() => () => {
    clearTimeout(wakeTimer);
    clearTimeout(stallTimer);
  });

  const rootClass = css({
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    bg: "zinc.950",
    color: "white",
    "& [data-chrome]": {
      opacity: "0",
      pointerEvents: "none",
      transition: "opacity {durations.fast} {easings.standard}",
      _motionReduce: { transition: "none" },
    },
    "&[data-awake] [data-chrome], &[data-attention] [data-chrome], &:has(:focus-visible) [data-chrome]":
      { opacity: "1", pointerEvents: "auto" },
    "&[data-awake] [data-line], &[data-attention] [data-line], &:has(:focus-visible) [data-line]":
      { opacity: "0" },
    "@media (hover: hover)": {
      "&:hover [data-chrome]": { opacity: "1", pointerEvents: "auto" },
      "&:hover [data-line]": { opacity: "0" },
    },
  });

  const control = css({
    display: "grid",
    placeItems: "center",
    flex: "none",
    w: { base: "44px", md: "36px" },
    h: { base: "44px", md: "36px" },
    rounded: "full",
    border: "none",
    bg: "transparent",
    color: "white",
    cursor: "pointer",
    transition:
      "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
    _hover: { bg: "overlay.controlHover" },
    _active: { transform: "scale(0.94)" },
    _motionReduce: { transition: "none", _active: { transform: "none" } },
  });

  const icon = css({ w: "18px", h: "18px" });
</script>

<div
  bind:this={root}
  role="group"
  aria-label={label}
  data-awake={awake || undefined}
  data-attention={attention || undefined}
  class={rootClass}
>
  <video
    bind:this={video}
    bind:paused
    bind:ended
    bind:currentTime={time}
    bind:duration={videoDuration}
    bind:muted
    {src}
    {poster}
    {loop}
    playsinline
    preload="metadata"
    aria-hidden="true"
    tabindex="-1"
    onloadedmetadata={() => (ready = true)}
    onwaiting={onStall}
    onplaying={onUnstall}
    oncanplay={onUnstall}
    onseeked={onUnstall}
    onpause={onUnstall}
    class={css({
      position: "absolute",
      inset: "0",
      w: "full",
      h: "full",
      objectFit: tile ? "cover" : "contain",
    })}
  ></video>

  <button
    type="button"
    onclick={toggle}
    aria-label={paused ? `Play ${label}` : `Pause ${label}`}
    class={cx(
      focusRing,
      css({
        position: "absolute",
        inset: "0",
        border: "none",
        bg: "transparent",
        cursor: "pointer",
        _focusVisible: { outlineOffset: "-3px" },
      }),
    )}
  ></button>

  {#if attention && !stalled}
    <span
      aria-hidden="true"
      class={css({
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        display: "grid",
        placeItems: "center",
        w: "56px",
        h: "56px",
        rounded: "full",
        bg: "rgba(9, 9, 11, 0.6)",
        pointerEvents: "none",
      })}
    >
      <IconPlay class={css({ w: "22px", h: "22px", ml: "2px" })} />
    </span>
  {/if}

  {#if stalled}
    <span
      aria-hidden="true"
      class={css({
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        pointerEvents: "none",
      })}
    >
      <span class="rd-spinner"></span>
    </span>
  {/if}

  {#if tile && onOpen}
    <button
      type="button"
      data-chrome
      onclick={onOpen}
      aria-label="Open in lightbox"
      class={cx(
        focusRing,
        control,
        css({
          position: "absolute",
          top: "6px",
          right: "6px",
          bg: "rgba(9, 9, 11, 0.5)",
        }),
      )}
    >
      <IconExpand aria-hidden="true" class={icon} />
    </button>
  {/if}

  <div
    data-line
    aria-hidden="true"
    class={css({
      position: "absolute",
      left: "0",
      right: "0",
      bottom: "0",
      h: "2px",
      bg: "rgba(255, 255, 255, 0.28)",
      pointerEvents: "none",
      transition: "opacity {durations.fast} {easings.standard}",
      _motionReduce: { transition: "none" },
    })}
  >
    <div
      class={css({ h: "full", bg: "white" })}
      style:width="{fraction * 100}%"
    ></div>
  </div>

  <div
    data-chrome
    class={css({
      position: "absolute",
      left: "0",
      right: "0",
      bottom: "0",
      display: "flex",
      alignItems: "center",
      gap: "2px",
      px: "4px",
      pt: "32px",
      bg: "linear-gradient(to top, rgba(9, 9, 11, 0.72), transparent)",
    })}
  >
    <button
      type="button"
      onclick={toggle}
      aria-label={paused ? "Play" : "Pause"}
      class={cx(focusRing, control)}
    >
      {#if paused}
        <IconPlay aria-hidden="true" class={icon} />
      {:else}
        <IconPause aria-hidden="true" class={icon} />
      {/if}
    </button>

    <span
      class={css({
        textStyle: "type.small",
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        px: "4px",
      })}
    >
      {formatClock(time)} / {formatClock(length)}
    </span>

    <div
      bind:this={track}
      role="slider"
      tabindex="0"
      aria-label="Seek"
      aria-valuemin="0"
      aria-valuemax={Math.round(length)}
      aria-valuenow={Math.round(time)}
      aria-valuetext="{formatClock(time)} of {formatClock(length)}"
      data-scrubbing={scrubbing || undefined}
      class={cx(
        focusRing,
        css({
          position: "relative",
          flex: "1",
          minW: "40px",
          h: { base: "44px", md: "36px" },
          display: "flex",
          alignItems: "center",
          cursor: "pointer",
          touchAction: "none",
          rounded: "full",
        }),
      )}
      onkeydown={onTrackKey}
      onpointerdown={(event) => {
        if (length <= 0) return;
        scrubbing = true;
        track?.setPointerCapture(event.pointerId);
        seekFromPointer(event);
      }}
      onpointermove={(event) => scrubbing && seekFromPointer(event)}
      onpointerup={() => (scrubbing = false)}
      onpointercancel={() => (scrubbing = false)}
    >
      <div
        class={css({
          w: "full",
          h: "4px",
          rounded: "full",
          bg: "rgba(255, 255, 255, 0.3)",
          position: "relative",
        })}
      >
        <div
          class={css({
            h: "full",
            rounded: "full",
            bg: "white",
          })}
          style:width="{fraction * 100}%"
        ></div>
        <div
          aria-hidden="true"
          class={css({
            position: "absolute",
            top: "50%",
            w: "12px",
            h: "12px",
            ml: "-6px",
            mt: "-6px",
            rounded: "full",
            bg: "white",
          })}
          style:left="{fraction * 100}%"
        ></div>
      </div>
    </div>

    {#if audio === true}
      <button
        type="button"
        onclick={() => (muted = !muted)}
        aria-label={muted ? "Unmute" : "Mute"}
        class={cx(focusRing, control)}
      >
        {#if muted}
          <IconVolumeOff aria-hidden="true" class={icon} />
        {:else}
          <IconVolumeOn aria-hidden="true" class={icon} />
        {/if}
      </button>
    {/if}
  </div>
</div>

<style>
  .rd-spinner {
    display: block;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    border: 2px solid rgba(255, 255, 255, 0.25);
    border-top-color: #fff;
    animation: rd-spin 0.7s linear infinite;
  }
  @keyframes rd-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rd-spinner {
      animation-duration: 2.4s;
    }
  }
</style>
