<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { css, cx } from "#styled-system/css";
  import {
    columnClass,
    focusRing,
    outlineButton,
  } from "#lib/components/home/styles.ts";

  const status = $derived(page.status);

  const copy: Record<number, { title: string; detail: string }> = {
    404: { title: "Page not found", detail: "" },
    405: {
      title: "Not allowed",
      detail: "That request isn't supported here.",
    },
    500: {
      title: "Something broke",
      detail: "It's on my end. Try again in a moment.",
    },
    502: {
      title: "Briefly unavailable",
      detail: "The site is having a moment. Try again shortly.",
    },
    503: {
      title: "Briefly unavailable",
      detail: "The site is having a moment. Try again shortly.",
    },
  };

  const text = $derived(
    copy[status] ?? {
      title: "Something went wrong",
      detail: "Try again, or head back home.",
    },
  );
  const retryable = $derived(status >= 500);

  const primaryButton = css({
    bg: "text.primary",
    borderColor: "text.primary",
    color: "bg.primary",
    fontWeight: "600",
    _hover: { bg: "text.secondary", _dark: { bg: "zinc.300" } },
  });
</script>

<svelte:head>
  <title>{status} - {text.title}</title>
</svelte:head>

<main class={cx("page-main", css({ fontFamily: "schibsted" }))}>
  <div
    class={cx(
      columnClass,
      css({ px: "20px", pt: "120px", md: { px: "20px", pt: "176px" } }),
    )}
  >
    <p
      class={css({
        fontFamily: "geist",
        textStyle: "type.small",
        color: "text.tertiary",
      })}
    >
      {status}
    </p>
    <h1
      class={css({
        mt: "12px",
        textStyle: "type.display",
        color: "text.primary",
      })}
    >
      {text.title}
    </h1>
    <p
      class={css({
        mt: "12px",
        maxW: "520px",
        textStyle: "type.lede",
        color: "text.secondary",
      })}
    >
      {#if status === 404}
        Nothing lives at <code
          class={css({
            fontFamily: "geist",
            fontSize: "0.85em",
            color: "text.primary",
            overflowWrap: "anywhere",
          })}>{page.url.pathname}</code
        >.
      {:else}
        {text.detail}
      {/if}
    </p>
    <div
      class={css({
        display: "flex",
        flexWrap: "wrap",
        gap: "8px",
        mt: "32px",
      })}
    >
      <a
        href={resolve("/")}
        class={cx(focusRing, outlineButton, primaryButton)}
      >
        Back to home
      </a>
      {#if retryable}
        <button
          type="button"
          class={cx(focusRing, outlineButton)}
          onclick={() => location.reload()}
        >
          Try again
        </button>
      {/if}
    </div>
  </div>
</main>
