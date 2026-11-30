<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { goto } from "$app/navigation";
  import SocialIcon from "#lib/components/home/SocialIcon.svelte";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { isSafeHref } from "#lib/social-link.ts";
  import { telemetry } from "#lib/telemetry/index.ts";
  import type { ApiSocialLink } from "#lib/bindings/index.ts";

  interface Props {
    links: ApiSocialLink[];
  }

  let { links }: Props = $props();

  const NAMES = {
    github: "GitHub",
    linkedin: "LinkedIn",
    discord: "Discord",
    email: "Email",
  } as const;

  type Platform = keyof typeof NAMES;
  const shown = $derived(
    links.filter(
      (link): link is ApiSocialLink & { platform: Platform } =>
        link.visible && link.platform in NAMES,
    ),
  );

  function openDiscordModal(username: string) {
    goto("", {
      shallow: true,
      state: { discordModal: { open: true, username } },
    });
  }

  const tileClass = cx(
    focusRing,
    css({
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      h: "68px",
      minW: "0",
      rounded: "12px",
      borderWidth: "1px",
      borderColor: "border",
      bg: "surface",
      color: "text.secondary",
      fontFamily: "schibsted",
      textStyle: "type.small",
      fontWeight: "500",
      cursor: "pointer",
      textDecoration: "none",
      transition:
        "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
      _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
      _active: { transform: "scale(.98)" },
      _motionReduce: { transition: "none", _active: { transform: "none" } },
      md: {
        flexDirection: "row",
        gap: "8px",
        h: "40px",
        pl: "12px",
        pr: "16px",
        rounded: "8px",
        textStyle: "type.ui",
        color: "text.primary",
      },
    }),
  );

  const iconClass = css({
    w: "22px",
    h: "22px",
    color: "text.primary",
    flexShrink: "0",
    md: { w: "16px", h: "16px" },
  });
</script>

<div
  class={css({
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: "8px",
    mt: "24px",
    md: { display: "flex", flexWrap: "wrap", mt: "28px" },
  })}
>
  {#each shown as link (link.id)}
    {#if link.platform === "discord"}
      <button
        type="button"
        class={tileClass}
        onclick={() => {
          telemetry.trackExternalLink(`discord:${link.value}`, "social");
          openDiscordModal(link.value);
        }}
      >
        <SocialIcon platform="discord" class={iconClass} />
        {NAMES.discord}
      </button>
    {:else}
      {@const href =
        link.platform === "email" ? `mailto:${link.value}` : link.value}
      {#if isSafeHref(href)}
        <a
          {href}
          class={tileClass}
          onclick={() => telemetry.trackExternalLink(href, "social")}
        >
          <SocialIcon platform={link.platform} class={iconClass} />
          {NAMES[link.platform]}
        </a>
      {/if}
    {/if}
  {/each}
</div>
