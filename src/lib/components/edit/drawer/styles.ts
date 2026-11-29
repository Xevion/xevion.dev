import { css } from "#styled-system/css";

export const fieldLabel = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  textStyle: "type.ui",
  fontWeight: "600",
  color: "text.primary",
});

export const sectionLabel = css({
  textStyle: "type.ui",
  fontWeight: "600",
  color: "text.primary",
});

/** Text input: 44px tall on mobile (16px text so iOS does not zoom), 40px from `md`. */
export const textInput = css({
  w: "full",
  h: "44px",
  px: "12px",
  rounded: "12px",
  borderWidth: "1px",
  borderColor: "zinc.300",
  bg: "surface",
  color: "text.primary",
  fontFamily: "schibsted",
  fontSize: "16px",
  fontWeight: "400",
  lineHeight: "1.5",
  transition: "border-color {durations.fast} {easings.standard}",
  _placeholder: { color: "text.tertiary" },
  _hover: { borderColor: "zinc.400" },
  _focusVisible: {
    outline: "2px solid",
    outlineColor: "zinc.400",
    outlineOffset: "2px",
    _dark: { outlineColor: "zinc.500" },
  },
  _invalid: { borderColor: "red.500" },
  _disabled: { opacity: "0.5", cursor: "default" },
  _motionReduce: { transition: "none" },
  _dark: { borderColor: "zinc.700", _hover: { borderColor: "zinc.600" } },
  md: { h: "40px", rounded: "8px", fontSize: "15px" },
});

export const monoText = css({ fontFamily: "geist", fontSize: "15px" });

export const textArea = css({ minH: "92px", py: "10px", resize: "vertical" });

export const errorText = css({
  textStyle: "type.small",
  fontWeight: "400",
  color: "red.600",
  _dark: { color: "red.400" },
});

export const hintText = css({
  textStyle: "type.small",
  fontWeight: "400",
  color: "text.tertiary",
});

export const dangerGhost = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  h: "44px",
  px: "12px",
  rounded: "12px",
  color: "red.700",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "600",
  whiteSpace: "nowrap",
  cursor: "pointer",
  transition: "background-color {durations.fast} {easings.standard}",
  _hover: { bg: "red.50", _dark: { bg: "red.950" } },
  _disabled: { opacity: "0.5", cursor: "default" },
  _motionReduce: { transition: "none" },
  _dark: { color: "red.400" },
  md: { h: "40px", rounded: "8px" },
});

export const dangerButton = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  h: "44px",
  px: "16px",
  rounded: "12px",
  bg: "red.700",
  color: "white",
  fontFamily: "schibsted",
  textStyle: "type.ui",
  fontWeight: "600",
  whiteSpace: "nowrap",
  cursor: "pointer",
  transition: "background-color {durations.fast} {easings.standard}",
  _hover: { bg: "red.800" },
  _disabled: { opacity: "0.5", cursor: "default" },
  _motionReduce: { transition: "none" },
  md: { h: "40px", rounded: "8px" },
});

/** A bordered row or card used for sessions, tags and links. */
export const rowCard = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  borderWidth: "1px",
  borderColor: "border",
  rounded: "12px",
  bg: "surface",
});
