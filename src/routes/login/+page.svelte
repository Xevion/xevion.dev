<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { safeNextPath } from "#lib/redirects.ts";
  import { page } from "$app/state";
  import Button from "#lib/components/ui/Button.svelte";
  import Input from "#lib/components/ui/Input.svelte";
  import Backdrop from "#lib/components/ui/Backdrop.svelte";
  import { authStore } from "#lib/stores/auth.svelte.ts";
  import { getLogger } from "@logtape/logtape";
  import { css, cx } from "#styled-system/css";

  const logger = getLogger(["admin", "login"]);
  import { center } from "#styled-system/patterns";
  import { cardSurface } from "#lib/styles/ui.ts";

  let username = $state("");
  let password = $state("");
  let error = $state("");
  let loading = $state(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    error = "";
    loading = true;

    try {
      const failure = await authStore.login(username, password);

      if (!failure) {
        const nextUrl = safeNextPath(page.url.searchParams.get("next")) ?? "/";
        await goto(nextUrl, { refreshAll: true });
      } else if (failure.status === 429) {
        error = "Too many attempts. Try again later.";
      } else if (failure.status === 401) {
        error = "Invalid username or password";
      } else {
        error = failure.message;
      }
    } catch (err) {
      error = "An error occurred during login";
      logger.error("Login failed", { error: err });
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Sign in | xevion.dev</title>
</svelte:head>

<Backdrop />
<main class={cx("page-main", css({ color: "text.primary" }))}>
  <div class={center({ minH: "100vh", px: "4" })}>
    <div class={css({ w: "full", maxW: "md", spaceY: "4" })}>
      <!-- Login Form -->
      <div
        class={cx(
          cardSurface,
          css({
            rounded: "lg",
            p: "8",
            shadow: "2xl",
            shadowColor: "black/10",
            _dark: { shadowColor: "zinc.500/20" },
          }),
        )}
      >
        <form onsubmit={handleSubmit} class={css({ spaceY: "6" })}>
          <Input
            label="Username"
            type="text"
            bind:value={username}
            placeholder="admin"
            required
            disabled={loading}
          />

          <Input
            label="Password"
            type="password"
            bind:value={password}
            placeholder="••••••••"
            required
            disabled={loading}
          />

          {#if error}
            <div
              class={css({
                rounded: "md",
                bg: "red.500/10",
                borderWidth: "1px",
                borderColor: "red.500/20",
                p: "3",
                fontSize: "sm",
                color: "red.400",
              })}
            >
              {error}
            </div>
          {/if}

          <Button
            type="submit"
            variant="primary"
            class={css({ w: "full" })}
            disabled={loading || !username || !password}
          >
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>

      <!-- Back to site link -->
      <div class={css({ textAlign: "center" })}>
        <a
          href={resolve("/")}
          class={css({
            fontSize: "sm",
            color: "text.tertiary",
            _hover: { color: "text.primary" },
            transition: "colors",
          })}
        >
          ← Back to site
        </a>
      </div>
    </div>
  </div>
</main>
