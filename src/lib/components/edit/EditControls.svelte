<script lang="ts">
  import AccountButton from "#lib/components/edit/AccountButton.svelte";
  import EditStatus from "#lib/components/edit/EditStatus.svelte";
  import EditToggle from "#lib/components/edit/EditToggle.svelte";
  import type { ApiAccountSummary } from "#lib/bindings/index.ts";
  import { css } from "#styled-system/css";

  interface Props {
    account: ApiAccountSummary;
  }

  let { account }: Props = $props();
</script>

<div
  class={css({
    display: "flex",
    alignItems: "center",
    gap: "6px",
    ml: "2px",
  })}
>
  <EditStatus />
  <EditToggle />
  <AccountButton {account} />
</div>
