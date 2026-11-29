<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import ThemeToggle from "#lib/components/ThemeToggle.svelte";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import { lazyModule } from "#lib/edit/lazy.svelte.ts";
  import type { ApiAccountSummary } from "#lib/bindings/index.ts";

  interface Props {
    hasResume: boolean;
    /** Set only for the signed-in owner, which is what pulls in the edit controls. */
    account?: ApiAccountSummary | null;
  }

  let { hasResume, account = null }: Props = $props();

  const edit = lazyModule(
    () => import("#lib/components/edit/header.ts"),
    () => account !== null,
  );
</script>

{#snippet resume()}
  <a href="/resume" class={cx(focusRing, ghostButton)}>Resume</a>
{/snippet}

<!-- Not given a view-transition-name: it changes width between pages, and
     Firefox stretches a named group's image into the old box. -->
<div
  class={css({
    position: "fixed",
    top: "6px",
    right: "8px",
    zIndex: 50,
    display: "flex",
    alignItems: "center",
    gap: "4px",
    rounded: "12px",
    bg: "bg.primary/80",
    backdropFilter: "blur(8px)",
    md: {
      top: "16px",
      right: "max(8px, calc(50vw - 520px))",
      rounded: "8px",
    },
  })}
>
  {#if account && edit.current}
    {@const ProjectBar = edit.current.ProjectBar}
    <ProjectBar />
  {/if}
  {#if hasResume}
    {#if account}
      <span class={css({ display: "none", md: { display: "contents" } })}>
        {@render resume()}
      </span>
    {:else}
      {@render resume()}
    {/if}
  {/if}
  <ThemeToggle ghost />
  {#if account}
    {#if edit.current}
      {@const EditControls = edit.current.EditControls}
      <EditControls {account} />
    {:else}
      <span
        aria-hidden="true"
        class={css({ w: "170px", h: "44px", md: { w: "166px", h: "40px" } })}
      ></span>
    {/if}
  {/if}
</div>
