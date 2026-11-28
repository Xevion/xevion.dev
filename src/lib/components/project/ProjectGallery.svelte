<script lang="ts">
  import { css } from "#styled-system/css";
  import type { ApiProjectMedia } from "#lib/bindings/index.ts";
  import MediaTile from "./MediaTile.svelte";
  import Lightbox from "./Lightbox.svelte";

  // The Gallery section: a heading over a 2-up grid of tiles. On narrow screens
  // it becomes a horizontal swipe carousel.
  interface Props {
    media: ApiProjectMedia[];
  }

  let { media }: Props = $props();

  let lightboxOpen = $state(false);
  let lightboxIndex = $state(0);

  function open(i: number) {
    lightboxIndex = i;
    lightboxOpen = true;
  }

  const galleryGrid = css({
    display: "grid",
    gridTemplateColumns: { base: "none", md: "1fr 1fr" },
    gridAutoFlow: { base: "column", md: "row" },
    gridAutoColumns: { base: "85%", md: "auto" },
    gap: { base: "12px", md: "16px" },
    mt: { base: "14px", md: "16px" },
    overflowX: { base: "auto", md: "visible" },
    scrollSnapType: { base: "x mandatory", md: "none" },
    scrollPaddingLeft: { base: "20px", md: "0" },
    scrollbarWidth: "none",
    mx: { base: "-20px", md: "0" },
    px: { base: "20px", md: "0" },
    "&::-webkit-scrollbar": { display: "none" },
    "& > *": { scrollSnapAlign: "start" },
  });
</script>

<section class={css({ mt: { base: "36px", md: "48px" } })}>
  <h2 class={css({ textStyle: "type.h2", color: "text.primary" })}>Gallery</h2>
  <div class={galleryGrid}>
    {#each media as m, i (m.id)}
      <MediaTile {m} onOpen={() => open(i)} />
    {/each}
  </div>
</section>

<Lightbox
  {media}
  bind:index={lightboxIndex}
  open={lightboxOpen}
  onClose={() => (lightboxOpen = false)}
/>
