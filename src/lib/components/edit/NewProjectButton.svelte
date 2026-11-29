<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import { openDrawer } from "#lib/edit/drawer.ts";
  import IconPlus from "~icons/lucide/plus";
</script>

<button
  type="button"
  aria-label="New project"
  onclick={() => openDrawer({ kind: "new-project" })}
  class={cx(focusRing, primaryButton)}
>
  <IconPlus aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
  <span class={css({ display: "none", md: { display: "inline" } })}
    >New project</span
  >
</button>
