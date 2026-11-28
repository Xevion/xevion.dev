<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { primaryButton } from "#lib/components/edit/styles.ts";
  import IconPlus from "~icons/lucide/plus";
</script>

<a
  href="/admin/projects/new"
  aria-label="New project"
  class={cx(focusRing, primaryButton)}
>
  <IconPlus aria-hidden="true" class={css({ w: "16px", h: "16px" })} />
  <span class={css({ display: "none", md: { display: "inline" } })}
    >New project</span
  >
</a>
