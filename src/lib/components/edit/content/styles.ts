import { css, cx } from "#styled-system/css";

/** Look shared by the floating editor controls. */
export const panelSurface = css({
  p: "4px",
  overflow: "visible",
  borderWidth: "1px",
  borderColor: "border",
  rounded: "12px",
  bg: "surface",
  color: "text.primary",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  boxShadow: "0 12px 30px -12px rgba(24, 24, 27, 0.28)",
  _dark: { boxShadow: "0 12px 30px -12px rgba(0, 0, 0, 0.7)" },
});

/** A popover panel placed by script, so it carries no offsets of its own. */
export const panelClass = cx(
  panelSurface,
  css({ position: "fixed", inset: "auto", m: "0" }),
);

/** Square icon or text button for toolbars and bars: 44px on touch, 32px from `md`. */
export const barButton = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: "0",
  gap: "6px",
  minW: "32px",
  h: "32px",
  px: "8px",
  rounded: "8px",
  color: "text.secondary",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "500",
  whiteSpace: "nowrap",
  cursor: "pointer",
  transition:
    "background-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}",
  _motionReduce: { transition: "none" },
  _hover: {
    bg: "bg.secondary",
    color: "text.primary",
    _dark: { bg: "zinc.800" },
  },
  _disabled: {
    opacity: "0.35",
    cursor: "default",
    _hover: { bg: "transparent" },
  },
  "&[aria-pressed='true']": {
    bg: "zinc.900",
    color: "white",
    _dark: { bg: "zinc.100", color: "zinc.900" },
  },
  "@media (pointer: coarse), (max-width: 767px)": {
    minW: "44px",
    h: "44px",
    rounded: "10px",
  },
});

export const barDivider = css({
  w: "1px",
  h: "24px",
  mx: "4px",
  flexShrink: "0",
  bg: "border",
});

/** Pill-in-a-track choice, as the callout type picker. */
export const segmentTrack = css({
  display: "flex",
  p: "3px",
  rounded: "10px",
  bg: "bg.secondary",
  _dark: { bg: "zinc.800" },
});

export const segmentButton = css({
  h: "30px",
  px: "12px",
  rounded: "8px",
  fontSize: "13px",
  color: "text.secondary",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "500",
  cursor: "pointer",
  transition:
    "background-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}",
  _motionReduce: { transition: "none" },
  "&[aria-checked='true']": {
    bg: "surface",
    color: "text.primary",
    fontWeight: "600",
    boxShadow: "0 1px 2px rgba(24, 24, 27, 0.12)",
    _dark: { bg: "zinc.700" },
  },
  "@media (pointer: coarse), (max-width: 767px)": {
    h: "44px",
    fontSize: "15px",
  },
});

export const rowLabel = css({
  textStyle: "type.small",
  fontWeight: "500",
  color: "text.tertiary",
  px: "4px",
});

export const selectClass = css({
  h: "32px",
  px: "10px",
  rounded: "8px",
  borderWidth: "1px",
  borderColor: "zinc.300",
  bg: "surface",
  color: "text.primary",
  fontFamily: "schibsted",
  fontSize: "13px",
  cursor: "pointer",
  _dark: { borderColor: "zinc.700" },
  "@media (pointer: coarse), (max-width: 767px)": {
    h: "44px",
    rounded: "10px",
    fontSize: "16px",
  },
});

/** A menu row: 44px on touch, 32px with a pointer. */
export const menuRow = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  w: "full",
  minH: "32px",
  px: "10px",
  rounded: "8px",
  textAlign: "left",
  color: "text.primary",
  cursor: "pointer",
  transition: "background-color {durations.fast} {easings.standard}",
  _motionReduce: { transition: "none" },
  _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
  _disabled: {
    opacity: "0.35",
    cursor: "default",
    _hover: { bg: "transparent" },
  },
  "@media (pointer: coarse), (max-width: 767px)": { minH: "44px" },
});
