/** Form-field and icon-size styles shared by the standalone pages and ThemeToggle. */
import { css } from "#styled-system/css";

export const labelClass = css({
  display: "block",
  textStyle: "type.small",
  fontWeight: "500",
  color: "text.primary",
});

export const helpTextClass = css({
  textStyle: "type.small",
  color: "text.tertiary",
});

export const errorTextClass = css({
  textStyle: "type.small",
  color: "red.500",
});

export const fieldWrapperClass = css({ spaceY: "1.5" });

export const pageTitleClass = css({
  textStyle: "type.h2",
  color: "text.primary",
});

export const pageDescriptionClass = css({
  textStyle: "type.small",
  color: "text.tertiary",
});

/** Raised panel: white on light, a step above the page on dark. */
export const cardSurface = css({
  bg: { base: "surface", _dark: "surface.secondary" },
  borderWidth: "1px",
  borderColor: "border",
});

export const iconMd = css({ w: "5", h: "5" });
export const iconLg = css({ w: "6", h: "6" });

export const inputBase = css({
  display: "block",
  w: "full",
  rounded: "md",
  borderWidth: "1px",
  borderColor: "border",
  bg: "surface",
  px: "3",
  py: "2",
  fontSize: "sm",
  color: "text.primary",
  _placeholder: { color: "text.tertiary" },
  _focus: {
    borderColor: "indigo.500",
    outline: "none",
    ringWidth: "1px",
    ringColor: "indigo.500",
  },
  _disabled: { cursor: "not-allowed", opacity: "0.5" },
  transition: "colors",
});

export const inputError = css({
  borderColor: "red.500",
  _focus: { borderColor: "red.500", ringColor: "red.500" },
});
