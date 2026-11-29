import { defineConfig, defineRecipe } from "@pandacss/dev";

/**
 * Encode an inline SVG as a `mask-image` url, evaluated at config-build time. The
 * masked element's `background-color` tints it, so one icon serves light/dark and
 * any variant color. Used by the typed callout admonitions. Stroke is a literal
 * color (mask only reads alpha).
 */
const maskIcon = (svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const lucide = (paths: string) =>
  maskIcon(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${paths}</svg>`,
  );

const CALLOUT_ICON = {
  note: lucide(
    "<circle cx='12' cy='12' r='10'/><path d='M12 16v-4'/><path d='M12 8h.01'/>",
  ),
  tip: lucide(
    "<path d='M15 14c.2-1 .7-1.7 1.5-2.5C17.7 10.2 18 9 18 8a6 6 0 0 0-12 0c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5'/><path d='M9 18h6'/><path d='M10 22h4'/>",
  ),
  warning: lucide(
    "<path d='m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z'/><path d='M12 9v4'/><path d='M12 17h.01'/>",
  ),
};

export default defineConfig({
  preflight: true,

  include: ["./src/**/*.{js,ts,svelte}"],

  exclude: [],

  // Runtime-dynamic theming color (author-set per project, unknown at build
  // time, so not a token). Set via `style="--accent: …"` on a container and
  // consumed with `var(--accent)` / `color-mix(… var(--accent) …)` in css().
  // Registered as a typed custom property so it animates and autocompletes.
  globalVars: {
    "--accent": {
      syntax: "<color>",
      inherits: true,
      initialValue: "#71717a",
    },
    // Legible black/white ink for text painted on top of a solid --accent fill.
    "--accent-ink": {
      syntax: "<color>",
      inherits: true,
      initialValue: "#ffffff",
    },
  },

  // Class-based dark mode using .dark on <html>
  conditions: {
    extend: {
      dark: ".dark &, [data-theme=dark] &",
    },
  },

  theme: {
    extend: {
      tokens: {
        colors: {
          // Extra zinc shade not in default palette
          "zinc.850": { value: "#1d1d20" },
          // Controls layered over media (lightbox, gallery tiles). Theme-
          // independent — they always sit on imagery, not the page surface.
          overlay: {
            scrim: { value: "rgba(9, 9, 11, 0.9)" },
            control: { value: "rgba(255, 255, 255, 0.12)" },
            controlHover: { value: "rgba(255, 255, 255, 0.22)" },
            badge: { value: "rgba(255, 255, 255, 0.86)" },
          },
          // CLI-hero terminal palette. Always-dark (the cast doesn't follow the
          // site theme), so these are flat values, not semantic light/dark pairs.
          terminal: {
            bg: { value: "#1b1a18" },
            head: { value: "#211f1c" },
            border: { value: "#2e2b27" },
            dim: { value: "#6f6a62" },
            text: { value: "#d8d4cc" },
            cmd: { value: "#f2efe9" },
            muted: { value: "#8a857c" },
            err: { value: "#e0664f" },
          },
        },
        durations: {
          fast: { value: "150ms" },
          base: { value: "220ms" },
        },
        easings: {
          standard: { value: "cubic-bezier(0.22, 1, 0.36, 1)" },
        },
        fonts: {
          inter: { value: '"Inter Variable", sans-serif' },
          hanken: { value: '"Hanken Grotesk", sans-serif' },
          schibsted: { value: '"Schibsted Grotesk Variable", sans-serif' },
          geist: { value: '"Geist Mono", ui-monospace, monospace' },
        },
        fontSizes: {
          "10xl": { value: "10rem" },
          // Named ramp for the redesign's recurring (3+×) sizes. One-offs (the
          // 38px hero h1, 28px mobile h1, 18.5px lede) stay arbitrary px.
          meta: { value: "11px" }, // mono meta: ages, slugs, related type
          metaLg: { value: "11.5px" }, // status label, mobile pill
          caption: { value: "12.5px" }, // figcaptions, terminal body
          bodySm: { value: "13.5px" }, // rail facts, card/row blurb, buttons
          body: { value: "15.5px" }, // prose paragraph
          title: { value: "16.5px" }, // card + row project title
        },
      },
      semanticTokens: {
        colors: {
          bg: {
            primary: {
              value: { base: "#ffffff", _dark: "#000000" },
            },
            secondary: {
              value: { base: "#f4f4f5", _dark: "#09090b" },
            },
          },
          surface: {
            DEFAULT: {
              value: { base: "#ffffff", _dark: "#18181b" },
            },
            secondary: {
              value: { base: "#fafafa", _dark: "#27272a" },
            },
          },
          border: {
            DEFAULT: {
              value: { base: "#e4e4e7", _dark: "#27272a" },
            },
            subtle: {
              value: { base: "#f4f4f5", _dark: "#18181b" },
            },
            // Faint divider/rule hairline (section underlines, rail edges).
            hairline: {
              value: { base: "#ececee", _dark: "#27272a" },
            },
          },
          text: {
            primary: {
              value: { base: "#18181b", _dark: "#fafafa" },
            },
            secondary: {
              value: { base: "#52525b", _dark: "#d4d4d8" },
            },
            tertiary: {
              value: { base: "#71717a", _dark: "#a1a1aa" },
            },
          },
          admin: {
            bg: {
              value: { base: "#f9fafb", _dark: "#0a0a0b" },
            },
            bgSecondary: {
              value: { base: "#ffffff", _dark: "#18181b" },
            },
            surface: {
              value: { base: "#ffffff", _dark: "#27272a" },
            },
            surfaceHover: {
              value: { base: "#f3f4f6", _dark: "#3f3f46" },
            },
            border: {
              value: { base: "#e5e7eb", _dark: "#27272a" },
            },
            borderHover: {
              value: { base: "#d1d5db", _dark: "#3f3f46" },
            },
            text: {
              value: { base: "#111827", _dark: "#fafafa" },
            },
            textSecondary: {
              value: { base: "#4b5563", _dark: "#a1a1aa" },
            },
            textMuted: {
              value: { base: "#6b7280", _dark: "#71717a" },
            },
            accent: {
              value: { base: "#6366f1", _dark: "#6366f1" },
            },
            accentHover: {
              value: { base: "#818cf8", _dark: "#818cf8" },
            },
          },
        },
      },
      textStyles: {
        // Public-site type scale. Base is mobile, `md` and up is desktop. Family
        // and color are set by the page.
        "type.display": {
          value: {
            fontSize: "38px",
            lineHeight: "1.05",
            fontWeight: "800",
            letterSpacing: "-0.035em",
            md: { fontSize: "56px", lineHeight: "1" },
          },
        },
        "type.lede": {
          value: {
            fontSize: "18px",
            lineHeight: "1.5",
            fontWeight: "400",
            md: { fontSize: "20px" },
          },
        },
        "type.h2": {
          value: {
            fontSize: "20px",
            lineHeight: "1.3",
            fontWeight: "700",
            letterSpacing: "-0.02em",
            md: { fontSize: "24px", lineHeight: "1.25" },
          },
        },
        "type.body": {
          value: {
            fontSize: "16px",
            lineHeight: "1.65",
            fontWeight: "400",
            md: { fontSize: "17px" },
          },
        },
        "type.title": {
          value: {
            fontSize: "16px",
            lineHeight: "1.3",
            fontWeight: "600",
            letterSpacing: "-0.01em",
            md: { fontSize: "17px" },
          },
        },
        "type.ui": {
          value: { fontSize: "15px", lineHeight: "1.5" },
        },
        "type.small": {
          value: { fontSize: "13px", lineHeight: "1.4" },
        },
        // Uppercase mono micro-label (rail fact labels, "Built with").
        "label.micro": {
          value: {
            fontFamily: "geist",
            fontSize: "10px",
            fontWeight: "500",
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            color: "zinc.400",
          },
        },
        // Section heading (Gallery head + prose <h2>s).
        "heading.section": {
          value: {
            fontSize: "19px",
            fontWeight: "700",
            letterSpacing: "-0.01em",
            color: "zinc.900",
            _dark: { color: "white" },
          },
        },
        // Uppercase mono section eyebrow ("Related work").
        "label.eyebrow": {
          value: {
            fontFamily: "geist",
            fontSize: "13px",
            fontWeight: "500",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "zinc.400",
          },
        },
        // Uppercase mono status label (rail + mobile summary). Caller sets the
        // color (status hue); the rest of the recipe is shared so the three
        // former copies of this rule can't drift.
        "label.status": {
          value: {
            fontFamily: "geist",
            fontSize: "metaLg",
            fontWeight: "500",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
          },
        },
        "admin.pageTitle": {
          value: {
            fontSize: "xl",
            fontWeight: "semibold",
          },
        },
        "admin.pageDescription": {
          value: {
            fontSize: "sm",
          },
        },
        "admin.label": {
          value: {
            fontSize: "sm",
            fontWeight: "medium",
          },
        },
        "admin.helpText": {
          value: {
            fontSize: "xs",
          },
        },
        "admin.sectionTitle": {
          value: {
            fontSize: "lg",
            fontWeight: "semibold",
          },
        },
      },
      recipes: {
        button: defineRecipe({
          className: "button",
          description: "Admin button with multiple variants and sizes",
          // Consumed only through Button.svelte, which calls button({ variant, size })
          // with dynamic props. Panda can't see those values statically, so without
          // this it emits only the default variant — every danger/secondary/ghost/sized
          // button silently falls back to base styles. Force-generate the full matrix.
          staticCss: [{ variant: ["*"], size: ["*"] }],
          base: {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "medium",
            cursor: "pointer",
            transition: "all",
            _focusVisible: {
              outline: "none",
              ringWidth: "2px",
              ringOffset: "2px",
            },
            _disabled: {
              pointerEvents: "none",
              opacity: "0.5",
            },
          },
          variants: {
            variant: {
              primary: {
                bg: "admin.accent",
                color: "white",
                shadow: "sm",
                _hover: { bg: "admin.accentHover", shadow: "sm" },
                _focusVisible: { ringColor: "admin.accent" },
              },
              secondary: {
                bg: { base: "zinc.200/60", _dark: "zinc.600/50" },
                color: "admin.text",
                borderWidth: "1px",
                borderColor: { base: "zinc.400/50", _dark: "zinc.700" },
                _hover: {
                  borderColor: { base: "zinc.400", _dark: "zinc.500" },
                  bg: { base: "zinc.300/70", _dark: "zinc.500/60" },
                },
                _focusVisible: { ringColor: "admin.accent" },
              },
              danger: {
                bg: "red.600",
                color: "white",
                shadow: "sm",
                _hover: { bg: "red.500", shadow: "sm" },
                _focusVisible: { ringColor: "red.500" },
              },
              ghost: {
                color: "admin.text",
                _hover: { bg: "admin.surfaceHover" },
                _focusVisible: { ringColor: "admin.accent" },
              },
            },
            size: {
              sm: { h: "8", px: "3", fontSize: "sm", rounded: "sm" },
              md: { h: "9", px: "4", fontSize: "sm", rounded: "md" },
              lg: { h: "11", px: "6", fontSize: "base", rounded: "md" },
            },
          },
          defaultVariants: {
            variant: "primary",
            size: "md",
          },
        }),
        badge: defineRecipe({
          className: "badge",
          description: "Status badge for projects and events",
          // Consumed through Badge.svelte with a dynamic variant (project status /
          // event level), so Panda can't extract the values — emit them all.
          staticCss: [{ variant: ["*"] }],
          base: {
            display: "inline-flex",
            alignItems: "center",
            rounded: "full",
            px: "2.5",
            py: "0.5",
            fontSize: "xs",
            fontWeight: "medium",
          },
          variants: {
            variant: {
              active: { bg: "emerald.500/10", color: "emerald.400" },
              maintained: { bg: "indigo.500/10", color: "indigo.400" },
              archived: { bg: "zinc.500/10", color: "zinc.400" },
              hidden: { bg: "zinc.500/10", color: "zinc.500" },
              info: { bg: "teal.500/10", color: "teal.400" },
              warning: { bg: "amber.500/10", color: "amber.400" },
              error: { bg: "red.500/10", color: "red.400" },
              default: { bg: "zinc.500/10", color: "zinc.400" },
            },
          },
          defaultVariants: {
            variant: "default",
          },
        }),
        iconButton: defineRecipe({
          className: "icon-button",
          description: "Icon-only button for theme toggle and admin actions",
          base: {
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            rounded: "md",
            borderWidth: "1px",
            cursor: "pointer",
            transition: "all",
            transitionDuration: "200ms",
          },
          variants: {
            variant: {
              surface: {
                borderColor: "zinc.300",
                bg: "zinc.100",
                _hover: { bg: "zinc.200" },
                _dark: {
                  borderColor: "zinc.700",
                  bg: "zinc.900/50",
                  _hover: { bg: "zinc.800/70" },
                },
              },
            },
            size: {
              md: { w: "9", h: "9" },
            },
          },
          defaultVariants: {
            variant: "surface",
            size: "md",
          },
        }),
        prose: defineRecipe({
          className: "prose",
          description:
            "Long-form reading rhythm over sanitized TipTap HTML. Sizes follow the public type scale; var(--accent) tints only list markers, link underlines, quote rules and widget chrome. Reused by project detail + (future) blog.",
          base: {
            textStyle: "type.body",
            fontFamily: "schibsted",
            color: "zinc.800",
            _dark: { color: "zinc.300" },
            "& p": {
              m: "0",
              mt: { base: "14px", md: "16px" },
              textWrap: "pretty",
            },
            "& h2": {
              textStyle: "type.h2",
              color: "text.primary",
              m: "0",
              mt: { base: "36px", md: "48px" },
            },
            "& h3": {
              fontSize: { base: "17px", md: "18px" },
              lineHeight: "1.3",
              fontWeight: "700",
              letterSpacing: "-0.015em",
              color: "text.primary",
              m: "0",
              mt: { base: "28px", md: "32px" },
            },
            "& h4": {
              textStyle: "type.title",
              color: "text.primary",
              m: "0",
              mt: "24px",
            },
            // Each heading is its own permalink. scroll-margin keeps a jumped-to
            // heading clear of the viewport top. The link wrapping the heading
            // text reads as plain text and only tints to accent on hover.
            "& .rd-heading": { scrollMarginTop: "88px" },
            "& .rd-anchor": {
              color: "inherit",
              textDecoration: "none",
              transition: "color {durations.fast} {easings.standard}",
              _motionReduce: { transition: "none" },
            },
            "& .rd-anchor:hover": { color: "var(--accent)" },
            "& a": {
              color: "inherit",
              textDecoration: "underline",
              textDecorationColor:
                "color-mix(in srgb, var(--accent) 55%, transparent)",
              textDecorationThickness: "1.5px",
              textUnderlineOffset: "3px",
              transition:
                "text-decoration-color {durations.fast} {easings.standard}",
              _motionReduce: { transition: "none" },
              _hover: { textDecorationColor: "var(--accent)" },
            },
            "& ul, & ol": {
              m: "0",
              mt: { base: "14px", md: "16px" },
              p: "0",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            },
            "& ul": { listStyle: "none" },
            "& ul > li": { position: "relative", pl: "22px" },
            "& ul > li::before": {
              content: '""',
              position: "absolute",
              left: "3px",
              top: "0.68em",
              w: "5px",
              h: "5px",
              rounded: "1px",
              bg: "var(--accent)",
            },
            "& ol": { listStyle: "decimal", pl: "24px" },
            "& ol > li::marker": { color: "text.tertiary" },
            "& li > p": { mt: "0" },
            "& li > p + p": { mt: "8px" },
            "& li > :where(ul, ol)": { mt: "6px" },
            "& code": {
              fontFamily: "geist",
              fontSize: "0.875em",
              bg: "zinc.100",
              borderWidth: "1px",
              borderColor: "border.hairline",
              rounded: "4px",
              px: "5px",
              py: "1px",
              color: "text.primary",
              overflowWrap: "anywhere",
              boxDecorationBreak: "clone",
              _dark: { bg: "zinc.800", borderColor: "zinc.700" },
            },
            "& kbd": {
              fontFamily: "geist",
              fontSize: "0.82em",
              display: "inline-flex",
              alignItems: "center",
              minH: "1.5em",
              px: "6px",
              borderWidth: "1px",
              borderBottomWidth: "2px",
              borderColor: "zinc.300",
              rounded: "5px",
              bg: "surface",
              color: "zinc.700",
              whiteSpace: "nowrap",
              _dark: { borderColor: "zinc.600", color: "zinc.300" },
            },
            "& blockquote": {
              m: "0",
              mt: { base: "20px", md: "24px" },
              pl: "20px",
              borderLeftWidth: "2px",
              borderColor: "color-mix(in srgb, var(--accent) 60%, transparent)",
              color: "text.secondary",
              textWrap: "pretty",
            },
            "& blockquote > p:first-child": { mt: "0" },
            "& hr": {
              border: "none",
              borderTopWidth: "1px",
              borderColor: "border.hairline",
              m: "0",
              mt: { base: "32px", md: "40px" },
            },
            "& img": { maxW: "full", h: "auto" },
            "& .rd-figure": { m: "0", mt: { base: "22px", md: "28px" } },
            "& .rd-figure-media": {
              display: "block",
              w: "full",
              rounded: "12px",
              borderWidth: "1px",
              borderColor: "border.hairline",
              bg: "surface.secondary",
            },
            "& .rd-figure-cap": {
              textStyle: "type.small",
              mt: "10px",
              color: "text.tertiary",
              textAlign: "center",
              textWrap: "pretty",
            },
            "& .rd-codeblock": { m: "0", mt: { base: "14px", md: "16px" } },
            "& .gloss": {
              borderBottomWidth: "1px",
              borderBottomStyle: "dotted",
              borderColor: "color-mix(in srgb, var(--accent) 60%, transparent)",
              cursor: "help",
              position: "relative",
              outline: "none",
            },
            "& .gloss::after": {
              content: "attr(data-note)",
              position: "absolute",
              left: "0",
              top: "calc(100% + 7px)",
              zIndex: "20",
              w: "max-content",
              maxW: "min(260px, 70vw)",
              p: "8px 10px",
              rounded: "7px",
              bg: "zinc.900",
              color: "zinc.50",
              fontSize: "13px",
              lineHeight: "1.45",
              fontWeight: "400",
              whiteSpace: "normal",
              textWrap: "pretty",
              boxShadow: "0 8px 20px -8px rgba(0,0,0,.4)",
              opacity: "0",
              visibility: "hidden",
              transform: "translateY(-2px)",
              transition:
                "opacity {durations.fast} {easings.standard}, transform {durations.fast} {easings.standard}, visibility {durations.fast}",
              _motionReduce: { transition: "none" },
              pointerEvents: "none",
              _dark: { bg: "zinc.100", color: "zinc.900" },
            },
            "& .gloss:hover::after, & .gloss:focus::after, & .gloss:focus-visible::after":
              {
                opacity: "1",
                visibility: "visible",
                transform: "translateY(0)",
              },
            "& .rd-sidenote": {
              m: "0",
              mt: { base: "18px", md: "20px" },
              pl: "16px",
              borderLeftWidth: "2px",
              borderColor: "color-mix(in srgb, var(--accent) 45%, transparent)",
              "& p": {
                m: "0",
                fontSize: "15px",
                lineHeight: "1.55",
                color: "text.tertiary",
              },
              "& p + p": { mt: "8px" },
            },
            "& .rd-callout": {
              position: "relative",
              m: "0",
              mt: { base: "18px", md: "20px" },
              pl: "48px",
              pr: "18px",
              py: "16px",
              rounded: "12px",
              borderWidth: "1px",
              color: "zinc.700",
              _dark: { color: "zinc.300" },
              "& > *": { mt: "10px" },
              "& p": { m: "0", fontSize: "15px", lineHeight: "1.6" },
              "& p + p": { mt: "10px" },
              "& > :first-child": { mt: "0" },
            },
            "& .rd-callout::before": {
              content: '""',
              position: "absolute",
              left: "16px",
              top: "17px",
              w: "20px",
              h: "20px",
              backgroundColor: "var(--callout-hue)",
              maskSize: "contain",
              maskRepeat: "no-repeat",
              maskPosition: "center",
            },
            "& .rd-callout[data-variant='note']": {
              "--callout-hue": "#2563eb",
              borderColor: "color-mix(in srgb, #3b82f6 28%, transparent)",
              bg: "color-mix(in srgb, #3b82f6 6%, transparent)",
              _dark: { "--callout-hue": "#60a5fa" },
            },
            "& .rd-callout[data-variant='note']::before": {
              maskImage: CALLOUT_ICON.note,
            },
            "& .rd-callout[data-variant='tip']": {
              "--callout-hue": "#059669",
              borderColor: "color-mix(in srgb, #10b981 28%, transparent)",
              bg: "color-mix(in srgb, #10b981 6%, transparent)",
              _dark: { "--callout-hue": "#34d399" },
            },
            "& .rd-callout[data-variant='tip']::before": {
              maskImage: CALLOUT_ICON.tip,
            },
            "& .rd-callout[data-variant='warning']": {
              "--callout-hue": "#d97706",
              borderColor: "color-mix(in srgb, #f59e0b 32%, transparent)",
              bg: "color-mix(in srgb, #f59e0b 7%, transparent)",
              _dark: { "--callout-hue": "#fbbf24" },
            },
            "& .rd-callout[data-variant='warning']::before": {
              maskImage: CALLOUT_ICON.warning,
            },
            "& .rd-details": {
              m: "0",
              mt: { base: "18px", md: "20px" },
              borderWidth: "1px",
              borderColor: "border",
              rounded: "12px",
              overflow: "hidden",
              "& > summary": {
                cursor: "pointer",
                listStyle: "none",
                userSelect: "none",
                p: "10px 16px",
                minH: "44px",
                fontSize: "15px",
                fontWeight: "500",
                color: "text.primary",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              },
              "& > summary::-webkit-details-marker": { display: "none" },
              "& > summary::before": {
                content: '"\\203A"',
                display: "inline-block",
                color: "var(--accent)",
                fontWeight: "700",
                transition: "transform {durations.base} {easings.standard}",
                _motionReduce: { transition: "none" },
              },
              "&[open] > summary::before": { transform: "rotate(90deg)" },
              "& .rd-details-body": {
                p: "4px 16px 16px",
                borderTopWidth: "1px",
                borderColor: "border",
              },
              "& .rd-details-body > :first-child": { mt: "12px" },
              "@supports (interpolate-size: allow-keywords)": {
                interpolateSize: "allow-keywords",
                "&::details-content": {
                  blockSize: "0",
                  overflow: "clip",
                  opacity: "0",
                  transition:
                    "block-size {durations.base} {easings.standard}, opacity {durations.base} {easings.standard}, content-visibility {durations.base} allow-discrete",
                  _motionReduce: { transition: "none" },
                },
                "&[open]::details-content": {
                  blockSize: "auto",
                  opacity: "1",
                },
              },
            },
            "& > :first-child:first-child": { mt: "0" },
          },
        }),
      },
      keyframes: {
        "scrollbar-fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "vt-slide-to-left": {
          from: { transform: "translateX(0)", opacity: "1" },
          to: { transform: "translateX(-20px)", opacity: "0" },
        },
        "vt-slide-from-right": {
          from: { transform: "translateX(20px)", opacity: "0" },
          to: { transform: "translateX(0)", opacity: "1" },
        },
      },
    },
  },

  // Global styles for html/body and non-component CSS
  globalCss: {
    "html, body": {
      fontFamily: "inter",
      color: "text.primary",
    },
    body: {
      height: "100%",
      backgroundColor: "bg.primary",
      // overflow-x clipping lives on <html> only (see the `html` rule below).
      // `overflow-x: hidden` here would force <body>'s computed overflow-y to
      // `auto`, making <body> a scroll container that never actually scrolls
      // (the document scrolls on <html>) — which silently breaks `position:
      // sticky` for descendants like the project-detail rail. `clip` still
      // clips horizontal overflow without establishing a scroll container.
      overflowX: "clip",
    },
    // OverlayScrollbars theming
    "html:not(.dark) .os-scrollbar": {
      "--os-handle-bg": "rgba(0, 0, 0, 0.25) !important",
      "--os-handle-bg-hover": "rgba(0, 0, 0, 0.35) !important",
      "--os-handle-bg-active": "rgba(0, 0, 0, 0.45) !important",
    },
    "html.dark .os-scrollbar": {
      "--os-handle-bg": "rgba(255, 255, 255, 0.35) !important",
      "--os-handle-bg-hover": "rgba(255, 255, 255, 0.45) !important",
      "--os-handle-bg-active": "rgba(255, 255, 255, 0.55) !important",
    },
    ".os-scrollbar-handle": {
      borderRadius: "4px",
    },
    // Body scrollbar view-transition-names
    "body > .os-scrollbar-horizontal": {
      viewTransitionName: "scrollbar-h",
    },
    "body > .os-scrollbar-vertical": {
      viewTransitionName: "scrollbar-v",
    },
    ".os-scrollbar": {
      animation: "scrollbar-fade-in 300ms ease-out",
    },
    // Native scrollbars (Webkit) - light mode
    "html:not(.dark) ::-webkit-scrollbar": {
      width: "10px",
      height: "10px",
    },
    "html:not(.dark) ::-webkit-scrollbar-track": {
      background: "rgba(0, 0, 0, 0.05)",
      borderRadius: "4px",
    },
    "html:not(.dark) ::-webkit-scrollbar-thumb": {
      background: "rgba(0, 0, 0, 0.25)",
      borderRadius: "4px",
    },
    "html:not(.dark) ::-webkit-scrollbar-thumb:hover": {
      background: "rgba(0, 0, 0, 0.35)",
    },
    "html:not(.dark) ::-webkit-scrollbar-thumb:active": {
      background: "rgba(0, 0, 0, 0.45)",
    },
    // Native scrollbars (Webkit) - dark mode
    "html.dark ::-webkit-scrollbar": {
      width: "10px",
      height: "10px",
    },
    "html.dark ::-webkit-scrollbar-track": {
      background: "rgba(255, 255, 255, 0.05)",
      borderRadius: "4px",
    },
    "html.dark ::-webkit-scrollbar-thumb": {
      background: "rgba(255, 255, 255, 0.35)",
      borderRadius: "4px",
    },
    "html.dark ::-webkit-scrollbar-thumb:hover": {
      background: "rgba(255, 255, 255, 0.45)",
    },
    "html.dark ::-webkit-scrollbar-thumb:active": {
      background: "rgba(255, 255, 255, 0.55)",
    },
    // Native scrollbars (Firefox)
    ".native-scrollbar": {
      scrollbarWidth: "thin",
    },
    "html:not(.dark) .native-scrollbar": {
      scrollbarColor: "rgba(0, 0, 0, 0.25) rgba(0, 0, 0, 0.05)",
    },
    "html.dark .native-scrollbar": {
      scrollbarColor: "rgba(255, 255, 255, 0.35) rgba(255, 255, 255, 0.05)",
    },
    // Code-block chrome (github canvas + scrollbar) shared by the in-editor block
    // (lowlight, ContentEditor.svelte) and the public detail page block (Shiki,
    // projects/[slug]). Token colors are NOT shared — the editor approximates via
    // local `--cb-*` vars; the public page uses Shiki's inline per-token colors.
    html: {
      // Clips horizontal overflow site-wide and (via the forced overflow-y:
      // auto) makes <html> the document scroller. Kept off <body> so sticky
      // descendants resolve against this scroller — see the `body` rule above.
      overflowX: "hidden",
      "--code-canvas": "#f6f8fa",
      "--code-scrollbar": "#afb8c1",
    },
    "html.dark": {
      "--code-canvas": "#161b22",
      "--code-scrollbar": "#30363d",
    },
    // Hide native scrollbar on html/body - OverlayScrollbars handles body scrolling
    "html, body ": {
      scrollbarWidth: "none",
      msOverflowStyle: "none",
    },
    "html::-webkit-scrollbar, body::-webkit-scrollbar": {
      display: "none",
    },
    // Page main utility
    ".page-main": {
      position: "relative",
      flex: "1 0 auto",
      color: "{colors.zinc.900}",
      ".dark &": {
        color: "{colors.zinc.50}",
      },
    },
    // View Transitions API - theme toggle animation
    "::view-transition-old(root), ::view-transition-new(root)": {
      animation: "none",
      mixBlendMode: "normal",
    },
    // Persistent elements excluded from page transitions
    "::view-transition-old(theme-toggle), ::view-transition-old(scrollbar-h), ::view-transition-old(scrollbar-v)":
      {
        display: "none",
      },
    // The group too: the header changes width between pages (edit controls),
    // and an animated group would stretch the new image into the old box.
    "::view-transition-group(theme-toggle), ::view-transition-group(scrollbar-h), ::view-transition-group(scrollbar-v), ::view-transition-new(theme-toggle), ::view-transition-new(scrollbar-h), ::view-transition-new(scrollbar-v)":
      {
        animation: "none",
      },
    "@media (prefers-reduced-motion: reduce)": {
      "::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*)":
        { animation: "none" },
    },
    "@media (prefers-reduced-motion: no-preference)": {
      // Page content slides between routes.
      "::view-transition-old(page-content)": {
        animation: "vt-slide-to-left 250ms cubic-bezier(0.4, 0, 0.2, 1) both",
      },
      "::view-transition-new(page-content)": {
        animation:
          "vt-slide-from-right 250ms cubic-bezier(0.4, 0, 0.2, 1) both",
      },
      // Index to detail "morph": the opening card's cover and title fly into the
      // detail cover and h1, each as its own group, independent of the slide.
      "::view-transition-group(project-cover), ::view-transition-group(project-title)":
        {
          animationDuration: "520ms",
          animationTimingFunction: "cubic-bezier(.32, .72, 0, 1)",
        },
      "::view-transition-old(project-cover), ::view-transition-new(project-cover)":
        {
          mixBlendMode: "normal",
        },
    },
    // Media mask for project card backgrounds
    ".media-mask-fade-left": {
      maskImage:
        "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.08) 12%, rgba(0,0,0,0.2) 22%, rgba(0,0,0,0.4) 32%, rgba(0,0,0,0.65) 42%, rgba(0,0,0,0.85) 52%, black 65%)",
    },
  },

  outdir: "styled-system",
  importMap: "#styled-system",
});
