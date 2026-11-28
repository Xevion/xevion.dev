import { css } from "#styled-system/css";

/** Solid dark button for the primary action: 44px tall on mobile, 40px from `md`. */
export const primaryButton = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  h: "44px",
  px: "16px",
  rounded: "12px",
  borderWidth: "1px",
  borderColor: "zinc.900",
  bg: "zinc.900",
  color: "white",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "600",
  whiteSpace: "nowrap",
  cursor: "pointer",
  textDecoration: "none",
  transition:
    "background-color {durations.fast} {easings.standard}, opacity {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
  _hover: { bg: "zinc.700", borderColor: "zinc.700" },
  _active: { transform: "scale(.98)" },
  _disabled: {
    opacity: "0.45",
    cursor: "default",
    _hover: { bg: "zinc.900", borderColor: "zinc.900" },
    _active: { transform: "none" },
  },
  _motionReduce: { transition: "none", _active: { transform: "none" } },
  _dark: {
    bg: "zinc.100",
    borderColor: "zinc.100",
    color: "zinc.900",
    _hover: { bg: "white", borderColor: "white" },
    _disabled: {
      _hover: { bg: "zinc.100", borderColor: "zinc.100" },
    },
  },
  md: { h: "40px", rounded: "8px" },
});

/** Dimmed state for a ghost or outline button that has nothing to act on. */
export const dimWhenDisabled = css({
  _disabled: {
    opacity: "0.45",
    cursor: "default",
    _hover: { bg: "transparent" },
    _active: { transform: "none" },
  },
});

/** The amber dot and label shown while a draft differs from what is saved. */
export const unsavedLabel = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  px: "8px",
  textStyle: "type.small",
  fontWeight: "500",
  color: "text.secondary",
  whiteSpace: "nowrap",
});

export const unsavedDot = css({
  w: "8px",
  h: "8px",
  rounded: "full",
  bg: "amber.500",
});
