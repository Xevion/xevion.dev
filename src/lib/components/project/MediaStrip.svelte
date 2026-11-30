<script lang="ts">
  import { css } from "#styled-system/css";
  import type { ApiProjectMedia } from "#lib/bindings/index.ts";
  import MediaTile from "./MediaTile.svelte";
  import Lightbox from "./Lightbox.svelte";

  // Media not already shown in the post, as one row under the cover. Tiles share a height and
  // grow to fill the row when few; when many, the row scrolls (snapping) with the next one peeking.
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

  const strip = css({
    "--tile-h": { base: "230px", md: "300px" },
    "--tile-max-h": { base: "300px", md: "380px" },
    display: "flex",
    alignItems: "flex-start",
    gap: { base: "12px", md: "16px" },
    mt: { base: "20px", md: "28px" },
    mx: { base: "-20px", md: "0" },
    px: { base: "20px", md: "0" },
    pb: { md: "6px" },
    overflowX: "auto",
    scrollSnapType: "x proximity",
    scrollPaddingLeft: { base: "20px", md: "0" },
    overscrollBehaviorX: "contain",
    scrollbarWidth: { base: "none", md: "thin" },
    scrollbarColor: "{colors.zinc.300} transparent",
    "&::-webkit-scrollbar": { display: { base: "none", md: "block" } },
    _dark: { scrollbarColor: "{colors.zinc.700} transparent" },
  });
</script>

<section aria-label="Media" class={strip}>
  {#each media as m, i (m.id)}
    <MediaTile {m} eager={i < 2} onOpen={() => open(i)} />
  {/each}
</section>

<Lightbox
  {media}
  bind:index={lightboxIndex}
  open={lightboxOpen}
  onClose={() => (lightboxOpen = false)}
/>
