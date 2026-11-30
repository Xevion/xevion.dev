<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { labelClass, fieldWrapperClass, inputBase } from "#lib/styles/ui.ts";

  interface Props {
    label?: string;
    type?: "text" | "password";
    value: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    class?: string;
  }

  let {
    type = "text",
    value = $bindable(),
    label,
    placeholder,
    disabled = false,
    required = false,
    class: className,
  }: Props = $props();

  const inputId = `input-${Math.random().toString(36).substring(2, 11)}`;
</script>

<div class={cx(fieldWrapperClass, className)}>
  {#if label}
    <label for={inputId} class={labelClass}>
      {label}
      {#if required}
        <span class={css({ color: "red.500" })}>*</span>
      {/if}
    </label>
  {/if}

  <input
    id={inputId}
    {type}
    bind:value
    {placeholder}
    {disabled}
    {required}
    class={inputBase}
  />
</div>
