<script lang="ts">
  import { css } from "#styled-system/css";
  import IconChevronLeft from "~icons/lucide/chevron-left";
</script>

<nav
  class={css({
    display: "flex",
    alignItems: "center",
    h: { base: "56px", md: "72px" },
  })}
>
  <a
    href="/"
    class={css({
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      h: { base: "44px", md: "40px" },
      pl: "6px",
      pr: "12px",
      ml: "-6px",
      rounded: "8px",
      textStyle: "type.ui",
      fontWeight: "500",
      color: "text.secondary",
      textDecoration: "none",
      cursor: "pointer",
      transition: "color .15s ease",
      _hover: { color: "text.primary" },
    })}
  >
    <IconChevronLeft class={css({ w: "18px", h: "18px" })} />
    Projects
  </a>
</nav>
