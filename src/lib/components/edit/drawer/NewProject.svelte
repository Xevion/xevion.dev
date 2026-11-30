<script lang="ts">
  import { goto } from "$app/navigation";
  import { css, cx } from "#styled-system/css";
  import { createAdminProject } from "#lib/api.ts";
  import Drawer from "#lib/components/edit/drawer/Drawer.svelte";
  import {
    errorText,
    fieldLabel,
    monoText,
    textArea,
    textInput,
  } from "#lib/components/edit/drawer/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import { focusRing, ghostButton } from "#lib/components/home/styles.ts";
  import { clearDrawer, closeDrawer } from "#lib/edit/drawer.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";

  let name = $state("");
  let shortDescription = $state("");
  let githubRepo = $state("");
  let errors = $state<Record<string, string>>({});
  let creating = $state(false);
  const uid = $props.id();

  const field = css({ display: "flex", flexDirection: "column", gap: "8px" });

  const valid = $derived(name.trim() !== "" && shortDescription.trim() !== "");

  async function create(event?: Event) {
    event?.preventDefault();
    if (!valid || creating) return;
    creating = true;
    errors = {};
    const result = await createAdminProject({
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      githubRepo: githubRepo.trim() || undefined,
      status: "active",
      hidden: false,
      private: false,
      tagIds: [],
      relatedIds: [],
    });
    if (result.isErr()) {
      const { fieldErrors, message } = result.error;
      errors = fieldErrors ?? { form: message };
      creating = false;
      return;
    }
    await clearDrawer();
    editing.set(true);
    await goto(`/projects/${encodeURIComponent(result.value.slug)}`);
  }
</script>

{#snippet actions()}
  <button type="button" onclick={closeDrawer} class={cx(focusRing, ghostButton)}
    >Cancel</button
  >
  <button
    type="submit"
    form="new-project"
    disabled={!valid || creating}
    class={cx(focusRing, primaryButton)}
  >
    {creating ? "Creating" : "Create"}
  </button>
{/snippet}

<Drawer label="New project" onclose={closeDrawer}>
  <form
    id="new-project"
    onsubmit={create}
    class={css({ display: "flex", flexDirection: "column", gap: "24px" })}
  >
    {#if errors.form}
      <p role="alert" class={errorText}>{errors.form}</p>
    {/if}
    <div class={field}>
      <label class={fieldLabel}>
        Name
        <input
          bind:value={name}
          placeholder="Project name"
          autocomplete="off"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${uid}-name` : undefined}
          class={textInput}
        />
      </label>
      {#if errors.name}<span id="{uid}-name" class={errorText}
          >{errors.name}</span
        >{/if}
    </div>
    <div class={field}>
      <label class={fieldLabel}>
        Description
        <textarea
          bind:value={shortDescription}
          rows="3"
          placeholder="One-line description"
          aria-invalid={errors.shortDescription ? true : undefined}
          aria-describedby={errors.shortDescription
            ? `${uid}-description`
            : undefined}
          class={cx(textInput, textArea)}
        ></textarea>
      </label>
      {#if errors.shortDescription}
        <span id="{uid}-description" class={errorText}
          >{errors.shortDescription}</span
        >
      {/if}
    </div>
    <div class={field}>
      <label class={fieldLabel}>
        Repository
        <input
          bind:value={githubRepo}
          placeholder="owner/repo"
          autocomplete="off"
          spellcheck="false"
          aria-invalid={errors.githubRepo ? true : undefined}
          aria-describedby={errors.githubRepo ? `${uid}-repo` : undefined}
          class={cx(textInput, monoText)}
        />
      </label>
      {#if errors.githubRepo}
        <span id="{uid}-repo" class={errorText}>{errors.githubRepo}</span>
      {/if}
    </div>
    <div
      class={css({
        display: "flex",
        justifyContent: "flex-end",
        gap: "8px",
        md: { display: "none" },
      })}
    >
      {@render actions()}
    </div>
  </form>

  {#snippet footer()}
    <span></span>
    <span class={css({ display: "flex", gap: "8px" })}>
      {@render actions()}
    </span>
  {/snippet}
</Drawer>
