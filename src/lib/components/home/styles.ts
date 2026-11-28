import { css, cx } from "#styled-system/css";

export const focusRing = css({
  _focusVisible: {
    outline: "2px solid",
    outlineColor: "zinc.400",
    outlineOffset: "2px",
    _dark: { outlineColor: "zinc.500" },
  },
});

/** Bordered button: 44px tall on mobile, 40px from `md`. */
export const outlineButton = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  h: "44px",
  px: "16px",
  rounded: "12px",
  borderWidth: "1px",
  borderColor: "border",
  bg: "surface",
  color: "text.primary",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "500",
  whiteSpace: "nowrap",
  cursor: "pointer",
  textDecoration: "none",
  transition:
    "background-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
  _active: { transform: "scale(.98)" },
  _motionReduce: { transition: "none", _active: { transform: "none" } },
  _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
  md: { h: "40px", rounded: "8px" },
});

/** Borderless text or icon button, same hit sizes as {@link outlineButton}. */
export const ghostButton = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  h: "44px",
  px: "12px",
  rounded: "12px",
  color: "text.secondary",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "500",
  whiteSpace: "nowrap",
  cursor: "pointer",
  textDecoration: "none",
  transition:
    "background-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
  _active: { transform: "scale(.98)" },
  _motionReduce: { transition: "none", _active: { transform: "none" } },
  _hover: {
    bg: "bg.secondary",
    color: "text.primary",
    _dark: { bg: "zinc.800" },
  },
  md: { h: "40px", px: "16px", rounded: "8px" },
});

/** Square borderless icon button: 44px on mobile, 40px from `md`. */
export const ghostIconButton = css({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  w: "44px",
  h: "44px",
  rounded: "12px",
  color: "text.secondary",
  cursor: "pointer",
  transition:
    "background-color {durations.fast} {easings.standard}, color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
  _active: { transform: "scale(.94)" },
  _motionReduce: { transition: "none", _active: { transform: "none" } },
  _hover: {
    bg: "bg.secondary",
    color: "text.primary",
    _dark: { bg: "zinc.800" },
  },
  md: { w: "40px", h: "40px", rounded: "8px" },
});

/** Centered content column shared by the page and the footer. */
export const columnClass = css({
  w: "full",
  maxW: "1080px",
  mx: "auto",
  md: { px: "20px" },
});

/** Pill filter chip: 44px tall on mobile, 32px from `md`. */
export const facetChip = (on: boolean) =>
  cx(
    focusRing,
    css(
      {
        flexShrink: "0",
        h: "44px",
        px: "16px",
        rounded: "full",
        borderWidth: "1px",
        borderColor: "border",
        bg: "surface",
        color: "text.secondary",
        fontFamily: "schibsted",
        textStyle: "type.ui",
        fontWeight: "500",
        whiteSpace: "nowrap",
        maxW: "full",
        overflow: "hidden",
        textOverflow: "ellipsis",
        cursor: "pointer",
        transition:
          "background-color {durations.fast} {easings.standard}, border-color {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}",
        _hover: { bg: "bg.secondary", _dark: { bg: "zinc.800" } },
        _active: { transform: "scale(.97)" },
        _motionReduce: { transition: "none", _active: { transform: "none" } },
        md: { h: "32px", px: "12px" },
      },
      on && {
        bg: "text.primary",
        borderColor: "text.primary",
        color: "bg.primary",
        _hover: { bg: "text.primary", _dark: { bg: "text.primary" } },
      },
    ),
  );
