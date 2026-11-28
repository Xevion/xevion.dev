<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import type { TocItem } from "#lib/tiptap/render.server.ts";

  // Presentational: the active heading is computed by the page-level scroll-spy
  // (see toc-spy.svelte.ts) and passed in, so the desktop rail and the mobile
  // sheet share one source of truth and one scroll listener.
  let { toc, activeId }: { toc: TocItem[]; activeId: string } = $props();

  const link = css({
    display: "block",
    py: "6px",
    ml: "-1px",
    fontSize: "15px",
    lineHeight: "1.4",
    color: "text.secondary",
    textDecoration: "none",
    borderLeftWidth: "2px",
    borderColor: "transparent",
    transition:
      "color 150ms cubic-bezier(0.22, 1, 0.36, 1), border-color 150ms cubic-bezier(0.22, 1, 0.36, 1)",
    _hover: { color: "text.primary" },
    _motionReduce: { transition: "none" },
  });
  const active = css({
    color: "text.primary",
    fontWeight: "600",
    borderColor: "var(--accent)",
  });
</script>

<nav
  class={css({
    display: { base: "none", md: "block" },
    position: "sticky",
    top: "24px",
    pt: "4px",
    maxH: "calc(100vh - 48px)",
    overflowY: "auto",
  })}
  aria-label="Contents"
>
  <div
    class={css({
      textStyle: "type.ui",
      fontWeight: "600",
      color: "text.primary",
    })}
  >
    Contents
  </div>
  <ul
    class={css({
      listStyle: "none",
      m: "0",
      mt: "10px",
      p: "0",
      borderLeftWidth: "1px",
      borderColor: "border",
    })}
  >
    {#each toc as item (item.id)}
      <li>
        <a
          href="#{item.id}"
          class={cx(link, item.id === activeId && active)}
          style="padding-left: {item.level === 2 ? 14 : 26}px"
          aria-current={item.id === activeId ? "true" : undefined}
        >
          {item.text}
        </a>
      </li>
    {/each}
  </ul>
</nav>
