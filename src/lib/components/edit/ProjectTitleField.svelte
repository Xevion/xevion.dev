<script lang="ts">
  import EditableText from "#lib/components/edit/EditableText.svelte";
  import { projectDraft } from "#lib/edit/project-draft.svelte.ts";
  import type { ApiProjectDetail } from "#lib/bindings/index.ts";

  interface Props {
    project: ApiProjectDetail;
  }

  let { project }: Props = $props();
</script>

{#key projectDraft.nameEpoch}
  <EditableText
    value={project?.name ?? ""}
    label="Project name"
    error={projectDraft.errors.name || null}
    oninput={(next) => projectDraft.setName(next)}
  />
{/key}
