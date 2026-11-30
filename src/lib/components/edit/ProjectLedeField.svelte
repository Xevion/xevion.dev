<script lang="ts">
  import EditableText from "#lib/components/edit/EditableText.svelte";
  import { projectDraft } from "#lib/edit/project-draft.svelte.ts";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";

  interface Props {
    project: ApiProjectDetail;
  }

  let { project }: Props = $props();

  const error = $derived(
    projectDraft.errors.shortDescription || projectDraft.errors.form || null,
  );
</script>

{#key projectDraft.shortDescriptionEpoch}
  <EditableText
    value={project?.shortDescription ?? ""}
    label="Short description"
    {error}
    oninput={(next) => projectDraft.setShortDescription(next)}
  />
{/key}
