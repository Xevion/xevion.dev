<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { getLogger } from "@logtape/logtape";
  import { onMount } from "svelte";
  import { css, cx } from "#styled-system/css";
  import { getSettings, updateSettings, uploadResume } from "#lib/api.ts";
  import type { ApiSiteSettings, ApiSocialLink } from "#lib/bindings/index.ts";
  import PanelState from "#lib/components/edit/drawer/PanelState.svelte";
  import SwitchRow from "#lib/components/edit/drawer/SwitchRow.svelte";
  import {
    errorText,
    fieldLabel,
    monoText,
    rowCard,
    sectionLabel,
    textInput,
  } from "#lib/components/edit/drawer/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import {
    focusRing,
    ghostIconButton,
    outlineButton,
  } from "#lib/components/home/styles.ts";
  import { moveItem } from "#lib/edit/fields.ts";
  import { mergeSettings } from "#lib/edit/payload.ts";
  import { formatDateTime } from "#lib/time.ts";
  import IconChevron from "~icons/lucide/chevron-right";
  import IconArrowUp from "~icons/lucide/arrow-up";
  import IconArrowDown from "~icons/lucide/arrow-down";

  const logger = getLogger(["edit", "drawer", "site"]);

  let loaded = $state.raw<ApiSiteSettings | null>(null);
  let failed = $state(false);
  let siteTitle = $state("");
  let links = $state<ApiSocialLink[]>([]);
  let saving = $state(false);
  let uploading = $state(false);
  let errors = $state<Record<string, string>>({});
  let message = $state<string | null>(null);
  let fileInput = $state<HTMLInputElement>();
  let open = $state<string | null>(null);
  const uid = $props.id();

  function adopt(settings: ApiSiteSettings) {
    loaded = settings;
    siteTitle = settings.identity.siteTitle;
    links = settings.socialLinks.map((l) => ({ ...l }));
  }

  async function loadSettings() {
    await getSettings().match(adopt, (error) => {
      logger.warn("Settings failed to load", { error });
      failed = true;
    });
  }

  onMount(() => void loadSettings());

  const dirty = $derived(
    loaded !== null &&
      (siteTitle !== loaded.identity.siteTitle ||
        JSON.stringify(links) !== JSON.stringify(loaded.socialLinks)),
  );

  async function save(event?: Event) {
    event?.preventDefault();
    if (saving || !dirty) return;
    saving = true;
    errors = {};
    message = null;
    const fresh = await getSettings();
    if (fresh.isErr()) {
      errors = { form: fresh.error.message };
      saving = false;
      return;
    }
    const result = await updateSettings(
      mergeSettings(fresh.value, { siteTitle, socialLinks: links }),
    );
    if (result.isErr()) {
      const { fieldErrors, message: text } = result.error;
      errors = fieldErrors ?? { form: text };
      saving = false;
      return;
    }
    adopt(result.value);
    await refreshAll();
    message = "Saved";
    saving = false;
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      errors = { resume: "The resume has to be a PDF" };
      return;
    }
    uploading = true;
    errors = {};
    const result = await uploadResume(file);
    if (result.isErr()) {
      errors = { resume: result.error.message };
    } else if (loaded) {
      loaded = { ...loaded, identity: result.value };
      await refreshAll();
    }
    uploading = false;
  }

  const arrow = css({ md: { w: "40px", h: "40px" } });
</script>

{#if failed}
  <PanelState
    kind="error"
    message="Settings did not load."
    onretry={() => {
      failed = false;
      void loadSettings();
    }}
  />
{:else if loaded === null}
  <PanelState kind="loading" />
{:else}
  <form
    onsubmit={save}
    class={css({ display: "flex", flexDirection: "column", gap: "28px" })}
  >
    {#if errors.form}
      <p role="alert" class={errorText}>{errors.form}</p>
    {/if}

    <div class={css({ display: "flex", flexDirection: "column", gap: "8px" })}>
      <label class={fieldLabel}>
        Site title
        <input
          bind:value={siteTitle}
          autocomplete="off"
          aria-invalid={errors.siteTitle ? true : undefined}
          aria-describedby={errors.siteTitle ? `${uid}-title` : undefined}
          class={textInput}
        />
      </label>
      {#if errors.siteTitle}<span id="{uid}-title" class={errorText}
          >{errors.siteTitle}</span
        >{/if}
    </div>

    <div
      class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
      role="group"
      aria-labelledby="site-resume"
    >
      <span id="site-resume" class={sectionLabel}>Resume</span>
      <p class={css({ textStyle: "type.small", color: "text.secondary" })}>
        {#if loaded.identity.resumeUrl}
          <a
            href="/resume"
            target="_blank"
            rel="noopener noreferrer"
            class={css({ color: "text.primary", textDecoration: "underline" })}
            >Current resume</a
          >
          {#if loaded.identity.resumeUploadedAt}
            , uploaded {formatDateTime(loaded.identity.resumeUploadedAt)}
          {/if}
        {:else}
          No resume uploaded.
        {/if}
      </p>
      <button
        type="button"
        disabled={uploading}
        aria-describedby={errors.resume ? `${uid}-resume` : undefined}
        onclick={() => fileInput?.click()}
        class={cx(focusRing, outlineButton, css({ alignSelf: "flex-start" }))}
      >
        {uploading ? "Uploading" : "Upload PDF"}
      </button>
      <input
        bind:this={fileInput}
        type="file"
        accept="application/pdf"
        class={css({ display: "none" })}
        onchange={(e) => {
          void upload(e.currentTarget.files?.[0]);
          e.currentTarget.value = "";
        }}
      />
      {#if errors.resume}<span id="{uid}-resume" class={errorText}
          >{errors.resume}</span
        >{/if}
    </div>

    <div
      class={css({ display: "flex", flexDirection: "column", gap: "12px" })}
      role="group"
      aria-labelledby="site-links"
    >
      <span id="site-links" class={sectionLabel}>Social links</span>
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
        {#each links as link, i (link.id)}
          {@const expanded = open === link.id}
          <li
            class={cx(
              rowCard,
              css({ flexDirection: "column", alignItems: "stretch", gap: "0" }),
            )}
          >
            <div
              class={css({
                display: "flex",
                alignItems: "center",
                gap: "2px",
                pl: "4px",
                pr: "8px",
              })}
            >
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="link-{link.id}"
                onclick={() => (open = expanded ? null : link.id)}
                class={cx(
                  focusRing,
                  css({
                    flex: "1",
                    minW: "0",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    minH: "56px",
                    px: "12px",
                    textAlign: "left",
                    fontFamily: "schibsted",
                    cursor: "pointer",
                    rounded: "8px",
                  }),
                )}
              >
                <IconChevron
                  aria-hidden="true"
                  class={css({
                    w: "16px",
                    h: "16px",
                    flexShrink: "0",
                    color: "text.tertiary",
                    transition: "transform {durations.fast} {easings.standard}",
                    _motionReduce: { transition: "none" },
                  })}
                  style={expanded ? "transform: rotate(90deg)" : undefined}
                />
                <span
                  class={css({
                    display: "flex",
                    flexDirection: "column",
                    minW: "0",
                  })}
                >
                  <span
                    class={css({
                      textStyle: "type.ui",
                      fontWeight: "600",
                      truncate: true,
                    })}>{link.label || link.platform}</span
                  >
                  <span
                    class={css({
                      textStyle: "type.small",
                      color: "text.tertiary",
                      fontFamily: "geist",
                      truncate: true,
                    })}>{link.value}</span
                  >
                </span>
              </button>
              <button
                type="button"
                aria-label="Move {link.label} up"
                disabled={i === 0}
                onclick={() => (links = moveItem(links, i, i - 1))}
                class={cx(focusRing, ghostIconButton, arrow)}
              >
                <IconArrowUp
                  aria-hidden="true"
                  class={css({ w: "16px", h: "16px" })}
                />
              </button>
              <button
                type="button"
                aria-label="Move {link.label} down"
                disabled={i === links.length - 1}
                onclick={() => (links = moveItem(links, i, i + 1))}
                class={cx(focusRing, ghostIconButton, arrow)}
              >
                <IconArrowDown
                  aria-hidden="true"
                  class={css({ w: "16px", h: "16px" })}
                />
              </button>
              <SwitchRow
                compact
                label="Show {link.label} on the home page"
                checked={link.visible}
                onchange={(v) => void (link.visible = v)}
              />
            </div>
            {#if expanded}
              <div
                id="link-{link.id}"
                class={css({
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  p: "16px",
                  borderTopWidth: "1px",
                  borderColor: "border.hairline",
                })}
              >
                <label class={fieldLabel}>
                  Label
                  <input
                    bind:value={link.label}
                    autocomplete="off"
                    class={textInput}
                  />
                </label>
                <label class={fieldLabel}>
                  Value
                  <input
                    bind:value={link.value}
                    autocomplete="off"
                    spellcheck="false"
                    class={cx(textInput, monoText)}
                  />
                </label>
                <div
                  class={css({
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr)",
                    gap: "16px",
                    md: {
                      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                    },
                  })}
                >
                  <label class={fieldLabel}>
                    Platform
                    <input
                      bind:value={link.platform}
                      autocomplete="off"
                      spellcheck="false"
                      class={cx(textInput, monoText)}
                    />
                  </label>
                  <label class={fieldLabel}>
                    Icon
                    <input
                      bind:value={link.icon}
                      autocomplete="off"
                      spellcheck="false"
                      placeholder="simple-icons:github"
                      class={cx(textInput, monoText)}
                    />
                  </label>
                </div>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </div>

    <div
      class={css({
        display: "flex",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap",
      })}
    >
      <button
        type="submit"
        disabled={!dirty || saving}
        class={cx(focusRing, primaryButton)}
      >
        {saving ? "Saving" : "Save"}
      </button>
      <span
        role="status"
        class={css({ textStyle: "type.small", color: "text.secondary" })}
        >{#if message && !dirty}{message}{/if}</span
      >
    </div>
  </form>
{/if}
