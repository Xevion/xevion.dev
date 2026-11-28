<script lang="ts">
  import { css } from "#styled-system/css";
  import IconLock from "~icons/lucide/lock";

  interface Props {
    contact?: string;
  }

  let {
    contact = "mailto:xevion@xevion.dev?subject=About%20your%20project",
  }: Props = $props();
</script>

<p
  class={css({
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    mt: "20px",
    textStyle: "type.ui",
    color: "text.secondary",
  })}
>
  <IconLock class={css({ w: "16px", h: "16px", flexShrink: "0", mt: "4px" })} />
  <span>
    Closed source.
    <a
      href={contact}
      class={css({
        color: "text.primary",
        textDecoration: "underline",
        textUnderlineOffset: "3px",
        textDecorationColor:
          "color-mix(in srgb, var(--accent) 55%, transparent)",
        textDecorationThickness: "1.5px",
        transition:
          "text-decoration-color 150ms cubic-bezier(0.22, 1, 0.36, 1)",
        _motionReduce: { transition: "none" },
        _hover: { textDecorationColor: "var(--accent)" },
      })}>Ask me how it works.</a
    >
  </span>
</p>
