<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { getLogger } from "@logtape/logtape";
  import { css, cx } from "#styled-system/css";
  import { deleteProjectMedia, reorderProjectMedia } from "#lib/api.ts";
  import type { ApiProjectMedia } from "#lib/bindings/index.ts";
  import {
    dangerButton,
    errorText,
    sectionLabel,
  } from "#lib/components/edit/drawer/styles.ts";
  import {
    focusRing,
    ghostButton,
    outlineButton,
  } from "#lib/components/home/styles.ts";
  import { moveItem } from "#lib/edit/fields.ts";
  import {
    MEDIA_ACCEPT,
    analyzeStoredVideo,
    isAcceptedMedia,
    uploadMedia,
  } from "#lib/edit/media-upload.ts";
  import { needsAnalysis } from "#lib/media-display.ts";
  import IconPlus from "~icons/lucide/plus";
  import IconArrowLeft from "~icons/lucide/arrow-left";
  import IconArrowRight from "~icons/lucide/arrow-right";
  import IconTrash from "~icons/lucide/trash-2";
  import IconFilm from "~icons/lucide/film";
  import IconVolumeOff from "~icons/lucide/volume-x";
  import IconScan from "~icons/lucide/scan-line";

  const logger = getLogger(["edit", "drawer", "media"]);

  interface Props {
    projectId: string;
    media: ApiProjectMedia[];
  }

  interface Upload {
    id: string;
    name: string;
    progress: number;
    error?: string;
  }

  let { projectId, media }: Props = $props();

  let order = $state<string[] | null>(null);
  let uploads = $state<Upload[]>([]);
  let confirming = $state<string | null>(null);
  let message = $state<string | null>(null);
  let input = $state<HTMLInputElement>();
  let dragging = $state(false);
  let analysing = $state<{ done: number; total: number } | null>(null);

  $effect(() => {
    void media;
    order = null;
  });

  const items = $derived.by(() => {
    if (!order) return media;
    const byId = new Map(media.map((m) => [m.id, m]));
    return order.flatMap((id) => byId.get(id) ?? []);
  });

  const pending = $derived(media.filter(needsAnalysis));

  function thumb(item: ApiProjectMedia): string | undefined {
    const v = item.variants;
    return (v.thumb ?? v.medium ?? v.full ?? v.poster)?.url;
  }

  async function move(from: number, to: number) {
    const next = moveItem(items, from, to);
    order = next.map((m) => m.id);
    const result = await reorderProjectMedia(projectId, order);
    if (result.isErr()) {
      logger.warn("Media reorder failed", { error: result.error });
      message = result.error.message;
      order = null;
      return;
    }
    await refreshAll();
  }

  async function remove(id: string) {
    confirming = null;
    const result = await deleteProjectMedia(projectId, id);
    if (result.isErr()) {
      logger.warn("Media delete failed", { error: result.error });
      message = result.error.message;
      return;
    }
    await refreshAll();
  }

  async function upload(file: File) {
    const id = crypto.randomUUID();
    uploads = [...uploads, { id, name: file.name, progress: 0 }];
    const result = await uploadMedia(projectId, file, (progress) => {
      uploads = uploads.map((u) => (u.id === id ? { ...u, progress } : u));
    });
    if (result.isErr()) {
      logger.warn("Media upload failed", { error: result.error });
      uploads = uploads.map((u) =>
        u.id === id ? { ...u, error: result.error.message } : u,
      );
      return;
    }
    uploads = uploads.filter((u) => u.id !== id);
    await refreshAll();
  }

  async function analyzeVideos() {
    message = null;
    const queue = [...pending];
    const failed: string[] = [];
    let done = 0;
    analysing = { done, total: queue.length };
    for (const item of queue) {
      const result = await analyzeStoredVideo(projectId, item);
      if (result.isErr()) {
        logger.warn("Video analysis failed", {
          mediaId: item.id,
          error: result.error,
        });
        failed.push(result.error.message);
      }
      analysing = { done: ++done, total: queue.length };
    }
    analysing = null;
    if (failed.length > 0) {
      message = `${failed.length} of ${queue.length} videos failed: ${failed[0]}`;
    }
    await refreshAll();
  }

  function addFiles(files: FileList | null) {
    message = null;
    const rejected: string[] = [];
    for (const file of files ?? []) {
      if (isAcceptedMedia(file)) void upload(file);
      else rejected.push(file.name);
    }
    if (rejected.length > 0)
      message = `Unsupported file: ${rejected.join(", ")}`;
  }

  const badge = css({
    display: "inline-flex",
    alignItems: "center",
    h: "22px",
    rounded: "4px",
    bg: "black/70",
    color: "white",
    textStyle: "type.small",
  });

  const iconButton = css({
    display: "grid",
    placeItems: "center",
    w: "44px",
    h: "44px",
    rounded: "10px",
    color: "text.secondary",
    cursor: "pointer",
    _hover: {
      bg: "bg.secondary",
      color: "text.primary",
      _dark: { bg: "zinc.800" },
    },
    _disabled: {
      opacity: "0.35",
      cursor: "default",
      _hover: { bg: "transparent" },
    },
    md: { w: "32px", h: "32px", rounded: "6px" },
  });
</script>

<div
  role="group"
  aria-label="Media"
  ondragover={(e) => {
    e.preventDefault();
    dragging = true;
  }}
  ondragleave={() => (dragging = false)}
  ondrop={(e) => {
    e.preventDefault();
    dragging = false;
    addFiles(e.dataTransfer?.files ?? null);
  }}
  class={cx(
    css({
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      rounded: "12px",
    }),
    dragging &&
      css({
        outline: "2px dashed",
        outlineColor: "zinc.400",
        outlineOffset: "4px",
      }),
  )}
>
  <div class={sectionLabel}>Media</div>

  {#if items.length > 0}
    <ul
      class={css({
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: "10px",
        listStyle: "none",
        m: "0",
        p: "0",
      })}
    >
      {#each items as item, i (item.id)}
        <li
          class={css({
            borderWidth: "1px",
            borderColor: "border",
            rounded: "12px",
            overflow: "hidden",
            bg: "surface",
          })}
        >
          <div
            class={css({
              position: "relative",
              aspectRatio: "4 / 3",
              bg: "bg.secondary",
              _dark: { bg: "zinc.800" },
            })}
          >
            {#if thumb(item)}
              <img
                src={thumb(item)}
                alt=""
                loading="lazy"
                class={css({ w: "full", h: "full", objectFit: "cover" })}
              />
            {:else}
              <span
                class={css({
                  position: "absolute",
                  inset: "0",
                  display: "grid",
                  placeItems: "center",
                  color: "text.tertiary",
                })}
              >
                <IconFilm
                  aria-hidden="true"
                  class={css({ w: "24px", h: "24px" })}
                />
              </span>
            {/if}
            {#if item.mediaType === "video"}
              <span
                class={css({
                  position: "absolute",
                  left: "8px",
                  top: "8px",
                  display: "flex",
                  gap: "4px",
                })}
              >
                <span class={cx(badge, css({ px: "6px" }))}>Video</span>
                {#if item.metadata?.hasAudio === false}
                  <span
                    role="img"
                    aria-label="No audio"
                    title="No audio"
                    class={cx(
                      badge,
                      css({ w: "22px", justifyContent: "center" }),
                    )}
                  >
                    <IconVolumeOff
                      aria-hidden="true"
                      class={css({ w: "13px", h: "13px" })}
                    />
                  </span>
                {/if}
              </span>
            {/if}
          </div>
          {#if confirming === item.id}
            <div
              class={css({
                display: "flex",
                gap: "6px",
                p: "6px",
                justifyContent: "flex-end",
              })}
            >
              <button
                type="button"
                class={cx(focusRing, ghostButton)}
                onclick={() => (confirming = null)}>Keep</button
              >
              <button
                type="button"
                class={cx(focusRing, dangerButton)}
                onclick={() => void remove(item.id)}>Delete</button
              >
            </div>
          {:else}
            <div
              class={css({ display: "flex", alignItems: "center", p: "2px" })}
            >
              <button
                type="button"
                aria-label="Move earlier"
                disabled={i === 0}
                onclick={() => void move(i, i - 1)}
                class={cx(focusRing, iconButton)}
              >
                <IconArrowLeft
                  aria-hidden="true"
                  class={css({ w: "16px", h: "16px" })}
                />
              </button>
              <button
                type="button"
                aria-label="Move later"
                disabled={i === items.length - 1}
                onclick={() => void move(i, i + 1)}
                class={cx(focusRing, iconButton)}
              >
                <IconArrowRight
                  aria-hidden="true"
                  class={css({ w: "16px", h: "16px" })}
                />
              </button>
              <button
                type="button"
                aria-label="Delete"
                onclick={() => (confirming = item.id)}
                class={cx(focusRing, iconButton, css({ ml: "auto" }))}
              >
                <IconTrash
                  aria-hidden="true"
                  class={css({ w: "16px", h: "16px" })}
                />
              </button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#each uploads as task (task.id)}
    <div
      class={css({
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        borderWidth: "1px",
        borderColor: "border",
        rounded: "8px",
        p: "10px",
      })}
    >
      <span
        class={css({
          textStyle: "type.small",
          color: "text.secondary",
          truncate: true,
        })}>{task.name}</span
      >
      {#if task.error}
        <span class={errorText}>{task.error}</span>
        <button
          type="button"
          class={cx(focusRing, ghostButton, css({ alignSelf: "flex-start" }))}
          onclick={() => (uploads = uploads.filter((u) => u.id !== task.id))}
          >Dismiss</button
        >
      {:else}
        <div
          role="progressbar"
          aria-label="Uploading {task.name}"
          aria-valuenow={task.progress}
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
            style:width="{task.progress}%"
          ></div>
        </div>
      {/if}
    </div>
  {/each}

  {#if message}
    <p class={errorText}>{message}</p>
  {/if}

  {#if pending.length > 0}
    <button
      type="button"
      disabled={analysing !== null}
      onclick={() => void analyzeVideos()}
      class={cx(focusRing, outlineButton, css({ alignSelf: "flex-start" }))}
    >
      <IconScan aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
      {#if analysing}
        Analyzing {analysing.done + 1} of {analysing.total}
      {:else}
        Analyze {pending.length === 1 ? "video" : `${pending.length} videos`}
      {/if}
    </button>
  {/if}

  <button
    type="button"
    onclick={() => input?.click()}
    class={cx(
      focusRing,
      outlineButton,
      css({ alignSelf: "flex-start", borderStyle: "dashed" }),
    )}
  >
    <IconPlus aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
    Add media
  </button>
  <input
    bind:this={input}
    type="file"
    multiple
    accept={MEDIA_ACCEPT.join(",")}
    class={css({ display: "none" })}
    onchange={(e) => {
      addFiles(e.currentTarget.files);
      e.currentTarget.value = "";
    }}
  />
</div>
