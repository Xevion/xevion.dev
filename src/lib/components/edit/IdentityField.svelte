<script lang="ts" module>
  import { createSerialQueue } from "#lib/edit/serial.ts";

  // Three fields share one settings document, so their saves must not overlap.
  const queue = createSerialQueue();
</script>

<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import EditableText from "#lib/components/edit/EditableText.svelte";
  import { updateSettings } from "#lib/api.ts";
  import { settingsUpdate, type IdentityField } from "#lib/edit/payload.ts";
  import { editing } from "#lib/stores/editing.svelte.ts";
  import type { ApiSiteSettings } from "#lib/bindings/index.ts";

  interface Props {
    field: IdentityField;
    settings: ApiSiteSettings;
    label: string;
    multiline?: boolean;
  }

  let { field, settings, label, multiline = false }: Props = $props();

  let error = $state<string | null>(null);

  async function commit(next: string): Promise<boolean> {
    if (field === "displayName" && next === "") {
      error = "Name cannot be empty";
      return false;
    }
    error = null;
    return queue.run(async () => {
      editing.report({ kind: "saving", message: "Saving" });
      const result = await updateSettings(
        settingsUpdate(settings, field, next),
      );
      if (result.isErr()) {
        error = result.error.message;
        editing.report({ kind: "error", message: "Couldn't save" });
        return false;
      }
      await refreshAll();
      editing.report({ kind: "saved", message: "Saved" });
      return true;
    });
  }
</script>

<EditableText
  value={settings.identity[field]}
  {label}
  {multiline}
  {error}
  oncommit={commit}
  oninput={() => (error = null)}
/>
