<script lang="ts">
  import { page } from "$app/state";
  import Manage from "#lib/components/edit/drawer/Manage.svelte";
  import NewProject from "#lib/components/edit/drawer/NewProject.svelte";
  import ProjectSettings from "#lib/components/edit/drawer/ProjectSettings.svelte";

  const drawer = $derived(page.state.drawer);
</script>

{#if drawer?.kind === "project" && page.data.project}
  <ProjectSettings />
{:else if drawer?.kind === "new-project"}
  <NewProject />
{:else if drawer?.kind === "manage"}
  <Manage tab={drawer.tab} tag={drawer.tag} />
{/if}
