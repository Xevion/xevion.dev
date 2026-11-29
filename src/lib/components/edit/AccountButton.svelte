<script lang="ts">
  import { css, cx } from "#styled-system/css";
  import { focusRing } from "#lib/components/home/styles.ts";
  import { lastManageTab, openDrawer } from "#lib/edit/drawer.ts";
  import type { ApiAccountSummary } from "#lib/bindings/index.ts";

  interface Props {
    account: ApiAccountSummary;
  }

  let { account }: Props = $props();
</script>

<button
  type="button"
  aria-label="Manage site"
  aria-haspopup="dialog"
  onclick={() => openDrawer({ kind: "manage", tab: lastManageTab() })}
  class={cx(
    focusRing,
    css({
      display: "grid",
      placeItems: "center",
      w: "44px",
      h: "44px",
      rounded: "full",
      borderWidth: "1px",
      borderColor: "border",
      bg: "surface.secondary",
      color: "text.secondary",
      fontFamily: "schibsted",
      fontSize: "13px",
      fontWeight: "700",
      cursor: "pointer",
      transition:
        "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
      _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
      _active: { transform: "scale(.96)" },
      _motionReduce: { transition: "none", _active: { transform: "none" } },
      md: { w: "40px", h: "40px" },
    }),
  )}
>
  {account.initials}
</button>
