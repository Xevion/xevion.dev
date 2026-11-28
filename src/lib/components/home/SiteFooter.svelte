<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import {
    columnClass,
    focusRing,
    ghostButton,
  } from "#lib/components/home/styles.ts";

  interface Props {
    displayName: string;
    hasResume: boolean;
  }

  let { displayName, hasResume }: Props = $props();
</script>

<footer class={cx(columnClass, css({ mt: "8px", md: { mt: "72px" } }))}>
  <div
    class={css({
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      mx: "20px",
      pt: "12px",
      pb: "24px",
      borderTopWidth: "1px",
      borderColor: "border.hairline",
      fontFamily: "schibsted",
      md: { mx: "0", h: "72px", py: "0", gap: "4px" },
    })}
  >
    <span
      class={css({ textStyle: "type.ui", color: "text.tertiary", minW: "0" })}
    >
      {displayName}
    </span>
    <nav
      aria-label="Site"
      class={css({ display: "flex", mr: "-12px", md: { mr: "0", gap: "4px" } })}
    >
      {#if hasResume}
        <a href="/resume" class={cx(focusRing, ghostButton)}>Resume</a>
      {/if}
      <a href="/pgp" class={cx(focusRing, ghostButton)}>PGP key</a>
    </nav>
  </div>
</footer>
