<script lang="ts">
  import { css } from "#styled-system/css";
  import type { ApiProjectMedia } from "#lib/bindings/index.ts";
  import { tileAspect } from "#lib/media-display.ts";
  import MediaPlayer from "./MediaPlayer.svelte";
  import { revealOnLoad } from "./reveal.ts";
  import IconExpand from "~icons/lucide/maximize-2";

  // One strip tile: an image (the whole tile opens the lightbox) or a video (MediaPlayer). The
  // figure sizes itself from the media's aspect, so the strip is the same height across tiles.
  interface Props {
    m: ApiProjectMedia;
    eager?: boolean;
    onOpen: () => void;
  }

  let { m, eager = false, onOpen }: Props = $props();

  const isVideo = $derived(m.mediaType === "video");
  const aspect = $derived(tileAspect(m));
  const medium = $derived(m.variants.medium ?? m.variants.full ?? null);
  const full = $derived(m.variants.full ?? null);
  const imageUrl = $derived(medium?.url ?? m.variants.thumb?.url ?? null);
  const srcset = $derived(
    medium && full && full.width > medium.width
      ? `${medium.url} ${medium.width}w, ${full.url} ${full.width}w`
      : undefined,
  );
  const posterUrl = $derived(
    m.variants.poster?.url ?? m.variants.thumb?.url ?? undefined,
  );
  const label = $derived(m.metadata?.label ?? null);
  const caption = $derived(m.metadata?.caption ?? null);

  const mediaFill = css({
    position: "absolute",
    inset: "0",
    w: "full",
    h: "full",
    objectFit: "cover",
    "&[data-pending]": { opacity: "0" },
    "&[data-reveal]": {
      transition: "opacity {durations.base} {easings.standard}",
      _motionReduce: { transition: "none" },
    },
  });
</script>

<figure
  style:--ar={aspect}
  class={css({
    m: "0",
    flexGrow: "var(--ar)",
    flexShrink: "0",
    flexBasis: "calc(var(--tile-h) * var(--ar))",
    maxW: "min(86vw, calc(var(--tile-max-h) * var(--ar)))",
    scrollSnapAlign: "start",
  })}
>
  <div
    class={css({
      position: "relative",
      w: "full",
      aspectRatio: "var(--ar)",
      rounded: "12px",
      overflow: "hidden",
      borderWidth: "1px",
      borderColor: "border",
      bg: "surface.secondary",
    })}
  >
    {#if isVideo && m.variants.video}
      <MediaPlayer
        src={m.variants.video.url}
        poster={posterUrl}
        label={m.metadata?.label ?? "video"}
        duration={m.metadata?.duration ?? m.variants.video.duration}
        hasAudio={m.metadata?.hasAudio}
        {onOpen}
      />
    {:else if imageUrl}
      <img
        src={imageUrl}
        {srcset}
        sizes="(min-width: 768px) 520px, 86vw"
        alt={m.metadata?.altText ?? label ?? ""}
        loading={eager ? "eager" : "lazy"}
        {@attach revealOnLoad}
        class={mediaFill}
      />
      <button
        type="button"
        onclick={onOpen}
        aria-label="Open in lightbox"
        class={css({
          position: "absolute",
          inset: "0",
          display: "grid",
          placeItems: "start end",
          p: "10px",
          bg: "transparent",
          border: "none",
          cursor: "pointer",
          transition: "background-color {durations.fast} {easings.standard}",
          _hover: { bg: "rgba(24,24,27,.05)" },
          _motionReduce: { transition: "none" },
        })}
      >
        <span
          class={css({
            display: "grid",
            placeItems: "center",
            w: "28px",
            h: "28px",
            rounded: "7px",
            bg: "overlay.badge",
            color: "zinc.600",
            borderWidth: "1px",
            borderColor: "zinc.200",
          })}
        >
          <IconExpand class={css({ w: "13px", h: "13px" })} />
        </span>
      </button>
    {/if}
  </div>

  {#if label || caption}
    <figcaption
      class={css({
        textStyle: "type.small",
        mt: "10px",
        color: "text.tertiary",
      })}
    >
      {#if label}<span
          class={css({
            color: "text.secondary",
            fontWeight: "500",
          })}>{label}.</span
        >{/if}
      {caption}
    </figcaption>
  {/if}
</figure>
