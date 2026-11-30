<script lang="ts">
  import "@fontsource-variable/inter/wght.css";
  import "@fontsource/hanken-grotesk/900.css";
  import "@fontsource-variable/schibsted-grotesk/wght.css";
  import "@fontsource/geist-mono/400.css";
  import "@fontsource/geist-mono/500.css";
  import "overlayscrollbars/overlayscrollbars.css";
  import "../app.css";
  import { OverlayScrollbars } from "overlayscrollbars";
  import { onMount } from "svelte";
  import { themeStore } from "#lib/stores/theme.svelte.ts";
  import { authStore } from "#lib/stores/auth.svelte.ts";
  import { page } from "$app/state";
  import { afterNavigate, onNavigate } from "$app/navigation";
  import { telemetry } from "#lib/telemetry/index.ts";
  import { morph } from "#lib/stores/morph.svelte.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import { lazyModule } from "#lib/edit/lazy.svelte.ts";
  import Clouds from "#lib/components/Clouds.svelte";
  import Dots from "#lib/components/Dots.svelte";
  import SiteHeaderActions from "#lib/components/home/SiteHeaderActions.svelte";
  import SiteFooter from "#lib/components/home/SiteFooter.svelte";
  import { css } from "#styled-system/css";

  // At least one screen tall, with the page's <main> growing so the footer sits
  // at the bottom of short pages instead of below the fold.
  const pageColumnClass = css({
    display: "flex",
    flexDirection: "column",
    minH: "100dvh",
  });

  // Reading scrim: keeps the dot/cloud field off the 1040px reading column and
  // lets it show through the side margins, never less than a 32px edge strip.
  // Below `md` the veil is near-solid with a thin falloff at the edges.
  const scrimClass = css({
    position: "fixed",
    inset: "0",
    zIndex: "-10",
    pointerEvents: "none",
    background:
      "linear-gradient(90deg, rgba(255,255,255,.8) 0, rgba(255,255,255,.95) 24px, rgba(255,255,255,.95) calc(100% - 24px), rgba(255,255,255,.8) 100%)",
    _dark: {
      background:
        "linear-gradient(90deg, rgba(0,0,0,.8) 0, rgba(0,0,0,.95) 24px, rgba(0,0,0,.95) calc(100% - 24px), rgba(0,0,0,.8) 100%)",
    },
    md: {
      background:
        "linear-gradient(90deg, rgba(255,255,255,0) max(0px, 50% - 640px), rgba(255,255,255,.85) max(16px, 50% - 560px), rgba(255,255,255,.96) max(32px, 50% - 520px), rgba(255,255,255,.96) min(100% - 32px, 50% + 520px), rgba(255,255,255,.85) min(100% - 16px, 50% + 560px), rgba(255,255,255,0) min(100%, 50% + 640px))",
      _dark: {
        background:
          "linear-gradient(90deg, rgba(0,0,0,0) max(0px, 50% - 640px), rgba(0,0,0,.85) max(16px, 50% - 560px), rgba(0,0,0,.96) max(32px, 50% - 520px), rgba(0,0,0,.96) min(100% - 32px, 50% + 520px), rgba(0,0,0,.85) min(100% - 16px, 50% + 560px), rgba(0,0,0,0) min(100%, 50% + 640px))",
      },
    },
  });

  let { children, data } = $props();

  // Background is chosen server-side (see +layout.server.ts) and arrives in the
  // SSR payload, so it's present on the first paint. Captured once, on purpose:
  // it stays fixed even as `data` changes across navigations.
  // svelte-ignore state_referenced_locally
  let backgroundComponent = $state<"clouds" | "dots" | null>(
    data?.background ?? null,
  );

  const defaultMetadata = {
    title: "Xevion.dev",
    description:
      "The personal website of Xevion, a full-stack software developer.",
    ogImage: "/api/og/home.png",
    url: "https://xevion.dev",
  };

  // Read from $page.data, not the layout's own `data`, so a page that returns its
  // own `metadata` (e.g. project pages) overrides the generic site card. Pages
  // that don't inherit the layout's metadata via SvelteKit's data merge.
  const metadata = $derived(
    page.data?.metadata ?? data?.metadata ?? defaultMetadata,
  );

  // Drawer code is fetched for the signed-in owner only, once editing is on or
  // a drawer is asked for.
  const drawers = lazyModule(
    () => import("#lib/components/edit/drawers.ts"),
    () => data?.user != null && (editing.on || !!page.state.drawer),
  );

  // The saved on/off preference is read once the owner is known to be signed in.
  $effect(() => {
    if (data?.user) editing.init();
  });

  // Login and CLI authorization are standalone pages with their own backdrop
  const isStandalone = (pathname: string | undefined) =>
    pathname === "/login" || !!pathname?.startsWith("/authorize/");
  const isStandaloneRoute = $derived(isStandalone(page.url.pathname));
  // Check if current route is internal (OG preview, etc.)
  const isInternalRoute = $derived(page.url.pathname.startsWith("/internal"));
  // Show global background for public pages only
  const showGlobalBackground = $derived(!isStandaloneRoute && !isInternalRoute);

  // Use View Transitions API for smooth page transitions (Chrome 111+, Safari 18+)
  onNavigate((navigation) => {
    if (navigation.shallow && navigation.type === "goto") return;

    // Skip transitions for same-page navigations or if API not supported
    if (
      !document.startViewTransition ||
      navigation.from?.url.pathname === navigation.to?.url.pathname
    ) {
      return;
    }

    // Skip transitions to and from the standalone pages (no shared chrome)
    if (
      isStandalone(navigation.from?.url.pathname) ||
      isStandalone(navigation.to?.url.pathname)
    ) {
      return;
    }

    return new Promise((resolve) => {
      document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });

  // Track page views on navigation (SPA navigations)
  afterNavigate(({ to, shallow, type }) => {
    if (shallow && type === "goto") return;

    if (to?.url.pathname) {
      telemetry.trackPageView(to.url.pathname);
    }
    // Release the morph target once we've landed anywhere that isn't a project
    // detail page (which re-arms it on mount for reverse navigation). onNavigate
    // has already captured the transition snapshot, so this won't break the morph.
    if (!to?.url.pathname.startsWith("/projects/")) {
      morph.slug = null;
    }
  });

  onMount(() => {
    // Initialize theme store
    themeStore.init();

    // Initialize auth store (checks sessionStorage for the session flag)
    authStore.init();

    // Initialize PostHog telemetry (page views tracked via afterNavigate)
    telemetry.init();

    // Initialize overlay scrollbars on the body element
    const osInstance = OverlayScrollbars(document.body, {
      scrollbars: {
        autoHide: "leave",
        autoHideDelay: 800,
        theme: themeStore.isDark ? "os-theme-dark" : "os-theme-light",
      },
    });

    return () => {
      osInstance?.destroy();
    };
  });
</script>

<svelte:head>
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192" />
  <link rel="apple-touch-icon" href="/apple-touch-icon-180.png" />
  <link rel="manifest" href="/site.webmanifest" />
  <meta
    name="theme-color"
    media="(prefers-color-scheme: light)"
    content="#ffffff"
  />
  <meta
    name="theme-color"
    media="(prefers-color-scheme: dark)"
    content="#000000"
  />

  <!-- Primary Meta Tags -->
  <title>{metadata.title}</title>
  <meta name="description" content={metadata.description} />
  <link rel="canonical" href={metadata.url} />

  <!-- Open Graph Meta Tags -->
  <meta property="og:type" content={metadata.type ?? "website"} />
  <meta property="og:url" content={metadata.url} />
  <meta property="og:title" content={metadata.title} />
  <meta property="og:description" content={metadata.description} />
  <meta property="og:image" content={metadata.ogImage} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  {#if metadata.imageAlt}
    <meta property="og:image:alt" content={metadata.imageAlt} />
  {/if}
  {#if metadata.type === "article"}
    {#if metadata.publishedTime}
      <meta
        property="article:published_time"
        content={metadata.publishedTime}
      />
    {/if}
    {#if metadata.modifiedTime}
      <meta property="article:modified_time" content={metadata.modifiedTime} />
    {/if}
  {/if}

  <!-- Twitter Card Meta Tags -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={metadata.title} />
  <meta name="twitter:description" content={metadata.description} />
  <meta name="twitter:image" content={metadata.ogImage} />
  {#if metadata.imageAlt}
    <meta name="twitter:image:alt" content={metadata.imageAlt} />
  {/if}
</svelte:head>

<!-- Persistent background layer - only for public routes -->
<!-- Deliberately not given a view-transition-name: Firefox renders a named
     group holding the WebGL canvas as empty, so the field would blank out on
     every navigation. In the root group it stays visible throughout. -->
{#if showGlobalBackground}
  <!-- Randomly chosen background component (Clouds or Dots) -->
  {#if backgroundComponent === "clouds"}
    <Clouds />
  {:else if backgroundComponent === "dots"}
    <Dots />
  {/if}

  <!-- Reading scrim sits above the background canvas, behind page content. -->
  <div class={scrimClass} aria-hidden="true"></div>

  <!-- Header buttons - persistent across page transitions -->
  <SiteHeaderActions
    hasResume={Boolean(data?.settings?.identity?.resumeUrl)}
    account={data?.user ?? null}
  />

  {#if drawers.current && data?.user}
    {@const DrawerHost = drawers.current.DrawerHost}
    <DrawerHost />
  {/if}
{/if}

<!-- Page content wrapper - this is what transitions between pages -->
<div
  class={showGlobalBackground ? pageColumnClass : undefined}
  style="view-transition-name: page-content"
>
  {@render children()}
  {#if showGlobalBackground}
    <SiteFooter
      displayName={data?.settings?.identity?.displayName ?? ""}
      hasResume={Boolean(data?.settings?.identity?.resumeUrl)}
    />
  {/if}
</div>
