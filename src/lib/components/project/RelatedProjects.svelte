<script lang="ts">
  import { css } from "#styled-system/css";
  import type { ApiRelatedProject } from "#lib/bindings/index.ts";
  import ProjectCover from "#lib/components/ProjectCover.svelte";
  import { resolveAccent } from "#lib/project-display.ts";
  import { morph } from "#lib/stores/morph.svelte.ts";

  // Curated related work in authored order: a list on narrow screens, three
  // cards across from `md`.
  interface Props {
    related: ApiRelatedProject[];
    onOpen?: (r: ApiRelatedProject) => void;
  }

  let { related, onOpen }: Props = $props();

  function go(r: ApiRelatedProject) {
    morph.slug = r.slug;
    onOpen?.(r);
  }
</script>

<section
  class={css({
    mt: { base: "48px", md: "88px" },
    pt: { base: "22px", md: "28px" },
    borderTopWidth: "1px",
    borderColor: "border",
  })}
>
  <h2 class={css({ textStyle: "type.h2", color: "text.primary" })}>Related</h2>
  <ul
    class={css({
      listStyle: "none",
      m: "0",
      mt: { base: "8px", md: "16px" },
      p: "0",
      display: { base: "block", md: "grid" },
      gridTemplateColumns: { md: "repeat(3, minmax(0, 1fr))" },
      gap: "16px",
    })}
  >
    {#each related as r (r.slug)}
      {@const blurb = r.shortDescription || r.projectType}
      <li class={css({ minW: "0" })}>
        <a
          href="/projects/{r.slug}"
          onclick={() => go(r)}
          class={css({
            display: "flex",
            alignItems: "center",
            gap: "14px",
            minH: "44px",
            py: { base: "10px", md: "14px" },
            px: { base: "0", md: "14px" },
            h: "full",
            rounded: "12px",
            borderWidth: { base: "0", md: "1px" },
            borderColor: "border",
            bg: { md: "surface" },
            textDecoration: "none",
            cursor: "pointer",
            transition: "border-color 150ms cubic-bezier(0.22, 1, 0.36, 1)",
            _motionReduce: { transition: "none" },
            _hover: {
              borderColor: "zinc.300",
              _dark: { borderColor: "zinc.600" },
            },
          })}
        >
          <span
            class={css({
              w: { base: "48px", md: "44px" },
              h: { base: "48px", md: "44px" },
              flexShrink: "0",
              rounded: "8px",
              overflow: "hidden",
              borderWidth: "1px",
              borderColor: "border.hairline",
              bg: "surface.secondary",
            })}
          >
            <ProjectCover
              seed={r.name}
              accent={resolveAccent(r.accentColor)}
              cols={5}
              rows={5}
              cell={10}
            />
          </span>
          <span
            class={css({
              display: "flex",
              flexDirection: "column",
              gap: "2px",
              minW: "0",
            })}
          >
            <span
              class={css({ textStyle: "type.title", color: "text.primary" })}
              >{r.name}</span
            >
            {#if blurb}
              <span
                class={css({
                  textStyle: "type.ui",
                  color: "text.secondary",
                  lineClamp: { base: "2", md: "1" },
                })}>{blurb}</span
              >
            {/if}
          </span>
        </a>
      </li>
    {/each}
  </ul>
</section>
