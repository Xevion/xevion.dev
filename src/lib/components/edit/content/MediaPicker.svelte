<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { untrack } from "svelte";
  import { getLogger } from "@logtape/logtape";
  import { css, cx } from "#styled-system/css";
  import type { ApiProjectMedia } from "#lib/bindings/index.ts";
  import {
    figureFromMedia,
    type FigureAttrs,
  } from "#lib/edit/content/figure.ts";
  import {
    MEDIA_ACCEPT,
    isAcceptedMedia,
    uploadMedia,
  } from "#lib/edit/media-upload.ts";
  import { focusRing, outlineButton } from "#lib/components/home/styles.ts";
  import { lockPageScroll } from "#lib/scroll-lock.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import { errorText } from "#lib/components/edit/drawer/styles.ts";
  import {
    barButton,
    panelSurface,
  } from "#lib/components/edit/content/styles.ts";
  import IconUpload from "~icons/lucide/upload";
  import IconFilm from "~icons/lucide/film";
  import IconVolumeOff from "~icons/lucide/volume-x";
  import IconX from "~icons/lucide/x";

  const logger = getLogger(["edit", "content", "media"]);

  interface Props {
    projectId: string;
    media: ApiProjectMedia[];
    onpick: (figure: FigureAttrs) => void;
    onclose: () => void;
  }

  let { projectId, media, onpick, onclose }: Props = $props();

  let dialog = $state<HTMLDialogElement>();
  let input = $state<HTMLInputElement>();
  let progress = $state<number | null>(null);
  let message = $state<string | null>(null);
  let settled = false;
  let pressedOutside = false;

  $effect(() => {
    const el = dialog;
    if (!el) return;
    // Opening and closing move focus, and the editor's focus handlers write state read elsewhere.
    untrack(() => el.showModal());
    const release = lockPageScroll();
    return () =>
      untrack(() => {
        release();
        if (el.open) el.close();
      });
  });

  // Closing before reporting keeps the browser's own focus restore ahead of the caller's.
  function settle(then: () => void) {
    if (settled) return;
    settled = true;
    if (dialog?.open) dialog.close();
    then();
  }

  function outside(event: MouseEvent): boolean {
    if (!dialog || event.target !== dialog) return false;
    const box = dialog.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  }

  const thumb = (item: ApiProjectMedia) =>
    (
      item.variants.thumb ??
      item.variants.medium ??
      item.variants.full ??
      item.variants.poster
    )?.url;

  function choose(item: ApiProjectMedia) {
    const figure = figureFromMedia(item);
    if (!figure) {
      message = "This media has no file a figure can show.";
      return;
    }
    settle(() => onpick(figure));
  }

  async function upload(file: File) {
    message = null;
    if (!isAcceptedMedia(file)) {
      message = `Unsupported file: ${file.name}`;
      return;
    }
    progress = 0;
    const result = await uploadMedia(
      projectId,
      file,
      (percent) => (progress = percent),
    );
    progress = null;
    if (result.isErr()) {
      logger.warn("Figure upload failed", { error: result.error });
      message = result.error.message;
      return;
    }
    void refreshAll();
    if (settled) {
      editing.report({
        kind: "saved",
        message: "Uploaded, ready in the media picker",
      });
      return;
    }
    choose(result.value);
  }
</script>

<dialog
  bind:this={dialog}
  aria-label="Insert image or video"
  onclose={() => settle(onclose)}
  onpointerdown={(event) => (pressedOutside = outside(event))}
  onclick={(event) => {
    if (pressedOutside && outside(event)) settle(onclose);
    pressedOutside = false;
  }}
  class={cx(
    panelSurface,
    "media-picker",
    css({
      position: "fixed",
      inset: "0",
      m: "auto",
      w: "min(30rem, calc(100vw - 24px))",
      h: "fit-content",
      maxH: "min(36rem, calc(100dvh - 24px))",
      overflowY: "auto",
      overscrollBehavior: "contain",
      p: "16px",
      flexDirection: "column",
      gap: "12px",
    }),
  )}
>
  <div class={css({ display: "flex", alignItems: "center" })}>
    <h2 class={css({ textStyle: "type.ui", fontWeight: "600", flex: "1" })}>
      Insert image or video
    </h2>
    <button
      type="button"
      aria-label="Close"
      onclick={() => settle(onclose)}
      class={cx(focusRing, barButton)}
    >
      <IconX aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
    </button>
  </div>

  {#if media.length > 0}
    <ul
      class={css({
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: "8px",
        listStyle: "none",
        m: "0",
        p: "0",
      })}
    >
      {#each media as item (item.id)}
        <li>
          <button
            type="button"
            aria-label={item.metadata?.altText ??
              item.metadata?.label ??
              `Insert ${item.mediaType}`}
            onclick={() => choose(item)}
            class={cx(
              focusRing,
              css({
                position: "relative",
                display: "block",
                w: "full",
                aspectRatio: "4 / 3",
                rounded: "10px",
                overflow: "hidden",
                borderWidth: "1px",
                borderColor: "border",
                bg: "bg.secondary",
                cursor: "pointer",
                _hover: { borderColor: "zinc.400" },
                _dark: { bg: "zinc.800" },
              }),
            )}
          >
            {#if thumb(item)}
              <img
                src={thumb(item)}
                alt=""
                loading="lazy"
                class={css({ w: "full", h: "full", objectFit: "cover" })}
              />
            {:else}
              <IconFilm
                aria-hidden="true"
                class={css({
                  w: "24px",
                  h: "24px",
                  m: "auto",
                  color: "text.tertiary",
                })}
              />
            {/if}
            {#if item.mediaType === "video"}
              <span
                class={css({
                  position: "absolute",
                  left: "6px",
                  top: "6px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  px: "6px",
                  rounded: "4px",
                  bg: "black/70",
                  color: "white",
                  textStyle: "type.small",
                })}
              >
                Video
                {#if item.metadata?.hasAudio === false}
                  <IconVolumeOff
                    role="img"
                    aria-label="No audio"
                    class={css({ w: "12px", h: "12px" })}
                  />
                {/if}
              </span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class={css({ textStyle: "type.small", color: "text.tertiary" })}>
      This project has no media yet. Upload an image or video to insert it.
    </p>
  {/if}

  {#if progress !== null}
    <div
      role="progressbar"
      aria-label="Uploading"
      aria-valuenow={progress}
      aria-valuemin="0"
      aria-valuemax="100"
      class={css({
        h: "4px",
        rounded: "full",
        bg: "bg.secondary",
        _dark: { bg: "zinc.800" },
      })}
    >
      <div
        class={css({ h: "full", rounded: "full", bg: "text.primary" })}
        style:width="{progress}%"
      ></div>
    </div>
  {/if}
  {#if message}
    <p role="alert" class={errorText}>{message}</p>
  {/if}

  <button
    type="button"
    disabled={progress !== null}
    onclick={() => input?.click()}
    class={cx(
      focusRing,
      outlineButton,
      css({ alignSelf: "flex-start", borderStyle: "dashed" }),
    )}
  >
    <IconUpload aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
    Upload new
  </button>
  <input
    bind:this={input}
    type="file"
    accept={MEDIA_ACCEPT.join(",")}
    class={css({ display: "none" })}
    onchange={(event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (file) void upload(file);
    }}
  />
</dialog>

<style>
  dialog.media-picker[open] {
    display: flex;
    animation: picker-in var(--durations-base) var(--easings-standard);
  }
  dialog.media-picker::backdrop {
    background: rgba(9, 9, 11, 0.5);
  }
  dialog.media-picker[open]::backdrop {
    animation: picker-fade var(--durations-base) var(--easings-standard);
  }
  @keyframes picker-in {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
  }
  @keyframes picker-fade {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    dialog.media-picker[open],
    dialog.media-picker[open]::backdrop {
      animation: none;
    }
  }
</style>
