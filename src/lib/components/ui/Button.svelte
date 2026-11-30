<script lang="ts">
  import { cx } from "#styled-system/css";
  import { button } from "#styled-system/recipes";

  interface Props {
    variant?: "primary" | "ghost";
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
    class?: string;
    children?: import("svelte").Snippet;
  }

  let {
    variant = "primary",
    type = "button",
    disabled = false,
    class: className,
    children,
  }: Props = $props();
</script>

<button {type} {disabled} class={cx(button({ variant }), className)}>
  {@render children?.()}
</button>
