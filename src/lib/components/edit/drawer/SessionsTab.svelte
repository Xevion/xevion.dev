<script lang="ts">
  import { getLogger } from "@logtape/logtape";
  import { onMount } from "svelte";
  import { css, cx } from "#styled-system/css";
  import { changePassword, getSessions, revokeSession } from "#lib/api.ts";
  import type { ApiSession } from "#lib/bindings/index.ts";
  import PanelState from "#lib/components/edit/drawer/PanelState.svelte";
  import {
    dangerButton,
    dangerGhost,
    errorText,
    fieldLabel,
    rowCard,
    textInput,
  } from "#lib/components/edit/drawer/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import {
    focusRing,
    ghostButton,
    outlineButton,
  } from "#lib/components/home/styles.ts";
  import { formatDateTime, timeAgo, timeAgoExact } from "#lib/time.ts";
  import IconMonitor from "~icons/lucide/monitor";
  import IconTerminal from "~icons/lucide/terminal";

  const logger = getLogger(["edit", "drawer", "sessions"]);

  let sessions = $state<ApiSession[] | null>(null);
  let failed = $state(false);
  let revoking = $state<string | null>(null);
  let busy = $state(false);
  let message = $state<string | null>(null);
  let errorMessage = $state<string | null>(null);
  let confirmingOthers = $state(false);

  let passwordOpen = $state(false);
  let currentPassword = $state("");
  let newPassword = $state("");
  let repeatPassword = $state("");
  let passwordErrors = $state<Record<string, string>>({});
  let changing = $state(false);
  const uid = $props.id();

  async function load() {
    await getSessions().match(
      (list) => {
        sessions = list;
        failed = false;
      },
      (error) => {
        logger.warn("Sessions failed to load", { error });
        failed = true;
      },
    );
  }

  onMount(() => void load());

  const others = $derived((sessions ?? []).filter((s) => !s.current));

  function title(session: ApiSession): string {
    if (session.sessionType === "cli")
      return session.label ? `CLI, ${session.label}` : "CLI token";
    return "Browser session";
  }

  async function revoke(id: string) {
    busy = true;
    errorMessage = null;
    const result = await revokeSession(id);
    if (result.isErr()) errorMessage = result.error.message;
    revoking = null;
    await load();
    busy = false;
  }

  async function signOutOthers() {
    busy = true;
    errorMessage = null;
    for (const session of others) {
      const result = await revokeSession(session.id);
      if (result.isErr()) {
        errorMessage = result.error.message;
        break;
      }
    }
    confirmingOthers = false;
    await load();
    busy = false;
  }

  async function submitPassword(event: Event) {
    event.preventDefault();
    if (changing) return;
    passwordErrors = {};
    if (newPassword !== repeatPassword) {
      passwordErrors = { repeat: "Passwords do not match" };
      return;
    }
    changing = true;
    const result = await changePassword(currentPassword, newPassword);
    if (result.isErr()) {
      const { fieldErrors, message: text } = result.error;
      passwordErrors = fieldErrors ?? { form: text };
    } else {
      const count = result.value.revokedSessions;
      message =
        count > 0
          ? `Password changed. ${count} other browser session${count === 1 ? "" : "s"} signed out.`
          : "Password changed.";
      passwordOpen = false;
      currentPassword = newPassword = repeatPassword = "";
      await load();
    }
    changing = false;
  }
</script>

<div class={css({ display: "flex", flexDirection: "column", gap: "12px" })}>
  {#if sessions === null && !failed}
    <PanelState kind="loading" />
  {:else if failed}
    <PanelState
      kind="error"
      message="Sessions did not load."
      onretry={() => {
        failed = false;
        void load();
      }}
    />
  {:else if sessions?.length === 0}
    <PanelState kind="empty" message="No active sessions." />
  {:else}
    <ul
      class={css({
        listStyle: "none",
        m: "0",
        p: "0",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      })}
    >
      {#each sessions ?? [] as session (session.id)}
        <li
          class={cx(
            rowCard,
            css({
              alignItems: "flex-start",
              gap: "14px",
              p: "16px",
              flexWrap: "wrap",
            }),
          )}
        >
          <span
            class={css({
              display: "grid",
              placeItems: "center",
              w: "40px",
              h: "40px",
              flexShrink: "0",
              rounded: "8px",
              bg: "bg.secondary",
              color: "text.secondary",
              _dark: { bg: "zinc.800" },
            })}
          >
            {#if session.sessionType === "cli"}
              <IconTerminal
                aria-hidden="true"
                class={css({ w: "18px", h: "18px" })}
              />
            {:else}
              <IconMonitor
                aria-hidden="true"
                class={css({ w: "18px", h: "18px" })}
              />
            {/if}
          </span>
          <span
            class={css({
              flex: "1",
              minW: "140px",
              display: "flex",
              flexDirection: "column",
              gap: "2px",
            })}
          >
            <span
              class={css({
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                textStyle: "type.ui",
                fontWeight: "600",
              })}
            >
              {title(session)}
              {#if session.current}
                <span
                  class={css({
                    textStyle: "type.small",
                    fontWeight: "500",
                    px: "8px",
                    rounded: "full",
                    bg: "emerald.50",
                    color: "emerald.700",
                    _dark: { bg: "emerald.950", color: "emerald.300" },
                  })}>This device</span
                >
              {/if}
            </span>
            <span
              class={css({ textStyle: "type.small", color: "text.secondary" })}
              title={formatDateTime(session.lastActiveAt)}
            >
              Active {timeAgoExact(session.lastActiveAt)}
            </span>
            <span
              class={css({ textStyle: "type.small", color: "text.tertiary" })}
            >
              Created {timeAgo(session.createdAt)}, expires {formatDateTime(
                session.expiresAt,
              )}
            </span>
          </span>
          {#if !session.current}
            {#if revoking === session.id}
              <span class={css({ display: "flex", gap: "8px" })}>
                <button
                  type="button"
                  disabled={busy}
                  class={cx(focusRing, ghostButton)}
                  onclick={() => (revoking = null)}>Keep</button
                >
                <button
                  type="button"
                  disabled={busy}
                  class={cx(focusRing, dangerButton)}
                  onclick={() => void revoke(session.id)}>Revoke</button
                >
              </span>
            {:else}
              <button
                type="button"
                class={cx(focusRing, outlineButton)}
                onclick={() => (revoking = session.id)}
                aria-label="Revoke {title(session)}">Revoke</button
              >
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#if errorMessage}
    <p role="alert" class={errorText}>{errorMessage}</p>
  {/if}
  <p
    role="status"
    class={css({ textStyle: "type.small", color: "text.secondary" })}
  >
    {#if message}{message}{/if}
  </p>

  <div
    class={css({
      mt: "16px",
      pt: "24px",
      borderTopWidth: "1px",
      borderColor: "border.hairline",
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      gap: "12px",
    })}
  >
    {#if passwordOpen}
      <form
        onsubmit={submitPassword}
        class={css({
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          w: "full",
        })}
      >
        {#if passwordErrors.form}
          <p role="alert" class={errorText}>{passwordErrors.form}</p>
        {/if}
        <div
          class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
        >
          <label class={fieldLabel}>
            Current password
            <input
              type="password"
              bind:value={currentPassword}
              autocomplete="current-password"
              aria-invalid={passwordErrors.currentPassword ? true : undefined}
              aria-describedby={passwordErrors.currentPassword
                ? `${uid}-currentPassword`
                : undefined}
              class={textInput}
            />
          </label>
          {#if passwordErrors.currentPassword}
            <span id="{uid}-currentPassword" class={errorText}
              >{passwordErrors.currentPassword}</span
            >
          {/if}
        </div>
        <div
          class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
        >
          <label class={fieldLabel}>
            New password
            <input
              type="password"
              bind:value={newPassword}
              autocomplete="new-password"
              aria-invalid={passwordErrors.newPassword ? true : undefined}
              aria-describedby={passwordErrors.newPassword
                ? `${uid}-newPassword`
                : undefined}
              class={textInput}
            />
          </label>
          {#if passwordErrors.newPassword}
            <span id="{uid}-newPassword" class={errorText}
              >{passwordErrors.newPassword}</span
            >
          {/if}
        </div>
        <div
          class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
        >
          <label class={fieldLabel}>
            Repeat new password
            <input
              type="password"
              bind:value={repeatPassword}
              autocomplete="new-password"
              aria-invalid={passwordErrors.repeat ? true : undefined}
              aria-describedby={passwordErrors.repeat
                ? `${uid}-repeat`
                : undefined}
              class={textInput}
            />
          </label>
          {#if passwordErrors.repeat}
            <span id="{uid}-repeat" class={errorText}
              >{passwordErrors.repeat}</span
            >
          {/if}
        </div>
        <span class={css({ display: "flex", gap: "8px" })}>
          <button
            type="button"
            class={cx(focusRing, ghostButton)}
            onclick={() => (passwordOpen = false)}>Cancel</button
          >
          <button
            type="submit"
            disabled={changing ||
              !currentPassword ||
              !newPassword ||
              !repeatPassword}
            class={cx(focusRing, primaryButton)}
            >{changing ? "Saving" : "Change password"}</button
          >
        </span>
      </form>
    {:else}
      <button
        type="button"
        class={cx(focusRing, outlineButton)}
        onclick={() => {
          passwordOpen = true;
          message = null;
        }}>Change password</button
      >
    {/if}

    {#if others.length > 0}
      {#if confirmingOthers}
        <span
          class={css({
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          })}
        >
          <span class={css({ textStyle: "type.ui", fontWeight: "500" })}>
            Revoke {others.length} other session{others.length === 1
              ? ""
              : "s"}, CLI tokens included?
          </span>
          <button
            type="button"
            disabled={busy}
            class={cx(focusRing, ghostButton)}
            onclick={() => (confirmingOthers = false)}>Cancel</button
          >
          <button
            type="button"
            disabled={busy}
            class={cx(focusRing, dangerButton)}
            onclick={() => void signOutOthers()}>Sign out</button
          >
        </span>
      {:else}
        <button
          type="button"
          class={cx(focusRing, dangerGhost, css({ px: "0" }))}
          onclick={() => (confirmingOthers = true)}
          >Sign out everywhere else</button
        >
      {/if}
    {/if}
  </div>
</div>
