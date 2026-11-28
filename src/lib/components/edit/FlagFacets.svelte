<script lang="ts">
  import { css } from "#styled-system/css";
  import { facetChip } from "#lib/components/home/styles.ts";
  import type { ApiAdminProject } from "#lib/bindings/index.ts";
  import type { ProjectFlag } from "#lib/edit/flags.ts";

  interface Props {
    projects: ApiAdminProject[];
    selected: ProjectFlag[];
    onToggle: (flag: ProjectFlag) => void;
  }

  let { projects, selected, onToggle }: Props = $props();

  const flags = $derived<{ flag: ProjectFlag; label: string; count: number }[]>(
    [
      {
        flag: "private",
        label: "Private",
        count: projects.filter((p) => p.private).length,
      },
      {
        flag: "hidden",
        label: "Hidden",
        count: projects.filter((p) => p.hidden).length,
      },
    ],
  );
</script>

<div
  role="group"
  aria-label="Filter by visibility"
  class={css({ display: "contents" })}
>
  <span
    aria-hidden="true"
    class={css({
      flexShrink: "0",
      w: "1px",
      h: "20px",
      alignSelf: "center",
      mx: "6px",
      bg: "border",
    })}
  ></span>
  {#each flags as { flag, label, count } (flag)}
    {@const on = selected.includes(flag)}
    <button
      type="button"
      aria-pressed={on}
      class={facetChip(on)}
      onclick={() => onToggle(flag)}
    >
      {label}
      <span class={on ? undefined : css({ color: "text.tertiary" })}
        >{count}</span
      >
    </button>
  {/each}
</div>
