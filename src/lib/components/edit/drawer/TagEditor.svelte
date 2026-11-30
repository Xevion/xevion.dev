<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { getLogger } from "@logtape/logtape";
  import { onMount } from "svelte";
  import { css, cx } from "#styled-system/css";
  import {
    createAdminTag,
    deleteAdminTag,
    getAdminTagBySlug,
    getRelatedTags,
    updateAdminTag,
  } from "#lib/api.ts";
  import type {
    ApiAdminProject,
    ApiRelatedTag,
    ApiTagWithCount,
  } from "#lib/bindings/index.ts";
  import Icon from "#lib/components/Icon.svelte";
  import TagIconPicker from "#lib/components/edit/drawer/TagIconPicker.svelte";
  import {
    dangerButton,
    dangerGhost,
    errorText,
    fieldLabel,
    monoText,
    sectionLabel,
    textInput,
  } from "#lib/components/edit/drawer/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import { closeDrawer } from "#lib/edit/drawer.ts";
  import { normalizeHex } from "#lib/edit/fields.ts";
  import IconChevronLeft from "~icons/lucide/chevron-left";

  const logger = getLogger(["edit", "drawer", "tag"]);

  const COLORS = [
    "06b6d4",
    "3b82f6",
    "6366f1",
    "a855f7",
    "ec4899",
    "f43f5e",
    "f97316",
    "f59e0b",
    "eab308",
    "84cc16",
    "22c55e",
    "10b981",
    "14b8a6",
    "0ea5e9",
    "a1a1aa",
  ];

  interface Props {
    /** The tag being edited, or null when creating one. */
    tag: ApiTagWithCount | null;
    ondone: () => void | Promise<void>;
  }

  let { tag, ondone }: Props = $props();
  const uid = $props.id();

  // svelte-ignore state_referenced_locally
  let name = $state(tag?.name ?? "");
  // svelte-ignore state_referenced_locally
  let slug = $state(tag?.slug ?? "");
  // svelte-ignore state_referenced_locally
  let icon = $state(tag?.icon ?? "");
  // svelte-ignore state_referenced_locally
  let color = $state(tag?.color ?? "");
  // svelte-ignore state_referenced_locally
  let hex = $state(tag?.color ? `#${tag.color}` : "");
  let errors = $state<Record<string, string>>({});
  let saving = $state(false);
  let confirmingDelete = $state(false);
  let projects = $state<ApiAdminProject[]>([]);
  let related = $state<ApiRelatedTag[]>([]);

  onMount(() => {
    if (!tag) return;
    const slugParam = tag.slug;
    void getAdminTagBySlug(slugParam).match(
      (found) => (projects = found.projects),
      (error) => logger.warn("Tag projects failed to load", { error }),
    );
    void getRelatedTags(slugParam).match(
      (found) => (related = found),
      (error) => logger.warn("Related tags failed to load", { error }),
    );
  });

  function setHex(value: string) {
    hex = value;
    const next = normalizeHex(value);
    if (next) {
      color = next;
      errors = { ...errors, color: "" };
    } else if (value.trim() === "") {
      color = "";
      errors = { ...errors, color: "" };
    } else {
      errors = { ...errors, color: "Use six hex digits" };
    }
  }

  function pick(value: string) {
    color = value;
    hex = value ? `#${value}` : "";
    errors = { ...errors, color: "" };
  }

  async function save(event?: Event) {
    event?.preventDefault();
    if (saving || !name.trim() || errors.color) return;
    saving = true;
    errors = {};
    const body = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      icon: icon || undefined,
      color: color || undefined,
    };
    const result = tag
      ? await updateAdminTag({ id: tag.id, ...body })
      : await createAdminTag(body);
    if (result.isErr()) {
      const { fieldErrors, message } = result.error;
      errors = fieldErrors ?? { form: message };
      saving = false;
      return;
    }
    await refreshAll();
    await ondone();
    saving = false;
  }

  async function remove() {
    if (!tag || saving) return;
    saving = true;
    const result = await deleteAdminTag(tag.id);
    if (result.isErr()) {
      errors = { form: result.error.message };
      saving = false;
      confirmingDelete = false;
      return;
    }
    await refreshAll();
    await ondone();
    saving = false;
  }

  const swatch = css({
    w: "44px",
    h: "44px",
    rounded: "12px",
    cursor: "pointer",
    md: { w: "32px", h: "32px", rounded: "8px" },
  });
</script>

<form
  onsubmit={save}
  class={css({ display: "flex", flexDirection: "column", gap: "24px" })}
>
  <button
    type="button"
    onclick={closeDrawer}
    class={cx(
      focusRing,
      ghostButton,
      css({ alignSelf: "flex-start", ml: "-12px" }),
    )}
  >
    <IconChevronLeft aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
    Tags
  </button>

  {#if errors.form}
    <p role="alert" class={errorText}>{errors.form}</p>
  {/if}

  <div class={css({ display: "flex", flexDirection: "column", gap: "8px" })}>
    <label class={fieldLabel}>
      Name
      <input
        bind:value={name}
        placeholder="TypeScript"
        autocomplete="off"
        aria-invalid={errors.name ? true : undefined}
        aria-describedby={errors.name ? `${uid}-name` : undefined}
        class={textInput}
      />
    </label>
    {#if errors.name}<span id="{uid}-name" class={errorText}>{errors.name}</span
      >{/if}
  </div>

  <div class={css({ display: "flex", flexDirection: "column", gap: "8px" })}>
    <label class={fieldLabel}>
      Slug
      <input
        bind:value={slug}
        placeholder={tag ? "Keep current" : "Generated from the name"}
        autocomplete="off"
        spellcheck="false"
        aria-invalid={errors.slug ? true : undefined}
        aria-describedby={errors.slug ? `${uid}-slug` : undefined}
        class={cx(textInput, monoText)}
      />
    </label>
    {#if errors.slug}<span id="{uid}-slug" class={errorText}>{errors.slug}</span
      >{/if}
  </div>

  <TagIconPicker bind:icon />

  <div
    class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
    role="group"
    aria-labelledby="tag-color"
  >
    <span id="tag-color" class={sectionLabel}>Color</span>
    <div class={css({ display: "flex", flexWrap: "wrap", gap: "8px" })}>
      {#each COLORS as value (value)}
        <button
          type="button"
          aria-label="Color #{value}"
          aria-pressed={color === value}
          onclick={() => pick(value)}
          class={cx(
            focusRing,
            swatch,
            color === value &&
              css({
                boxShadow:
                  "0 0 0 2px {colors.surface}, 0 0 0 4px {colors.text.primary}",
              }),
          )}
          style:background="#{value}"
        ></button>
      {/each}
    </div>
    <input
      value={hex}
      oninput={(e) => setHex(e.currentTarget.value)}
      aria-label="Color hex"
      placeholder="#"
      autocomplete="off"
      spellcheck="false"
      aria-invalid={errors.color ? true : undefined}
      aria-describedby={errors.color ? `${uid}-color` : undefined}
      class={cx(textInput, monoText, css({ maxW: "160px" }))}
    />
    {#if errors.color}<span id="{uid}-color" class={errorText}
        >{errors.color}</span
      >{/if}
  </div>

  <div
    class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
    role="group"
    aria-labelledby="tag-preview"
  >
    <span id="tag-preview" class={sectionLabel}>Preview</span>
    <span
      class={css({
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        alignSelf: "flex-start",
        h: "32px",
        px: "12px",
        rounded: "full",
        bg: "bg.secondary",
        textStyle: "type.ui",
        fontWeight: "500",
        _dark: { bg: "zinc.800" },
      })}
    >
      <span
        aria-hidden="true"
        class={css({ w: "10px", h: "10px", rounded: "3px" })}
        style:background={color ? `#${color}` : "#71717a"}
      ></span>
      {#if icon}
        <Icon {icon} sizeClass={css({ w: "16px", h: "16px" })} />
      {/if}
      {name.trim() || "Tag name"}
    </span>
  </div>

  {#if tag && projects.length > 0}
    <div
      class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
      role="group"
      aria-labelledby="tag-projects"
    >
      <span id="tag-projects" class={sectionLabel}
        >Projects ({projects.length})</span
      >
      <ul
        class={css({
          listStyle: "none",
          m: "0",
          p: "0",
          display: "flex",
          flexDirection: "column",
        })}
      >
        {#each projects as project (project.id)}
          <li>
            <a
              href="/projects/{project.slug}"
              class={cx(
                focusRing,
                css({
                  display: "flex",
                  alignItems: "center",
                  minH: "44px",
                  px: "8px",
                  mx: "-8px",
                  rounded: "8px",
                  color: "text.primary",
                  textStyle: "type.ui",
                  textDecoration: "none",
                  _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
                }),
              )}>{project.name}</a
            >
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if tag && related.length > 0}
    <div
      class={css({ display: "flex", flexDirection: "column", gap: "8px" })}
      role="group"
      aria-labelledby="tag-related"
    >
      <span id="tag-related" class={sectionLabel}>Often used with</span>
      <ul
        class={css({
          display: "flex",
          flexWrap: "wrap",
          gap: "6px",
          listStyle: "none",
          m: "0",
          p: "0",
        })}
      >
        {#each related as other (other.id)}
          <li
            class={css({
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              h: "32px",
              px: "12px",
              rounded: "full",
              bg: "bg.secondary",
              textStyle: "type.small",
              color: "text.secondary",
              _dark: { bg: "zinc.800" },
            })}
          >
            <span
              aria-hidden="true"
              class={css({ w: "8px", h: "8px", rounded: "2px" })}
              style:background={other.color ? `#${other.color}` : "#71717a"}
            ></span>
            {other.name}
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <div
    class={css({
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
      flexWrap: "wrap",
      pt: "20px",
      borderTopWidth: "1px",
      borderColor: "border.hairline",
    })}
  >
    {#if tag}
      {#if confirmingDelete}
        <span
          class={css({
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          })}
        >
          <span class={css({ textStyle: "type.ui", fontWeight: "500" })}>
            Remove from {tag.projectCount} project{tag.projectCount === 1
              ? ""
              : "s"}?
          </span>
          <button
            type="button"
            class={cx(focusRing, ghostButton)}
            onclick={() => (confirmingDelete = false)}>Cancel</button
          >
          <button
            type="button"
            disabled={saving}
            class={cx(focusRing, dangerButton)}
            onclick={() => void remove()}>Delete</button
          >
        </span>
      {:else}
        <button
          type="button"
          class={cx(focusRing, dangerGhost, css({ px: "0" }))}
          onclick={() => (confirmingDelete = true)}>Delete tag</button
        >
      {/if}
    {:else}
      <span></span>
    {/if}
    <span class={css({ display: "flex", gap: "8px" })}>
      <button
        type="button"
        class={cx(focusRing, ghostButton)}
        onclick={closeDrawer}>Cancel</button
      >
      <button
        type="submit"
        disabled={saving || !name.trim() || !!errors.color}
        class={cx(focusRing, primaryButton)}
      >
        {saving ? "Saving" : tag ? "Save" : "Create"}
      </button>
    </span>
  </div>
</form>
