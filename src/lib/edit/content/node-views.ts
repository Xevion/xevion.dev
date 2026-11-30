import type { NodeViewRenderer } from "@tiptap/core";
import { codeLanguages } from "#lib/tiptap/languages.ts";
import { isShowableSrc } from "#lib/edit/content/figure.ts";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

/**
 * Code block laid out like the published `.rd-codeblock`, with the language
 * picker standing where the published label is. Plain text has no label, so
 * its picker floats over the corner instead of taking space.
 */
export function codeBlockView(
  isHighlighted: (language: string) => boolean,
): NodeViewRenderer {
  return ({ node: initial, editor, getPos }) => {
    let node = initial;
    const dom = el("div", "rd-codeblock");
    const head = el("div", "rd-codeblock-head");
    head.contentEditable = "false";
    const select = el("select", "rd-lang");
    select.setAttribute("aria-label", "Code language");
    for (const lang of codeLanguages) {
      const option = el("option", "");
      option.value = lang.id;
      option.textContent = lang.label;
      select.appendChild(option);
    }
    head.appendChild(select);
    const body = el("div", "rd-codeblock-body");
    const pre = el("pre", "shiki rd-pre");
    const code = el("code", "");
    code.spellcheck = false;
    pre.appendChild(code);
    body.appendChild(pre);
    dom.appendChild(head);
    dom.appendChild(body);

    const sync = () => {
      const language = (node.attrs.language as string | null) ?? "text";
      if (!codeLanguages.some((lang) => lang.id === language)) {
        const option = el("option", "");
        option.value = language;
        option.textContent = language;
        select.appendChild(option);
      }
      select.value = language;
      head.toggleAttribute("data-chip", language === "text");
      dom.toggleAttribute(
        "data-plain",
        language === "text" || !isHighlighted(language),
      );
    };
    sync();

    select.addEventListener("change", () => {
      const pos = getPos();
      if (typeof pos !== "number") return;
      const language = select.value === "text" ? null : select.value;
      editor.view.dispatch(
        editor.state.tr.setNodeAttribute(pos, "language", language),
      );
    });

    return {
      dom,
      contentDOM: code,
      update(next) {
        if (next.type !== node.type) return false;
        node = next;
        sync();
        return true;
      },
      stopEvent: (event) => head.contains(event.target as Node),
      ignoreMutation: (mutation) =>
        mutation.type === "selection"
          ? head.contains(mutation.target)
          : !code.contains(mutation.target),
    };
  };
}

/**
 * Disclosure with an editable summary. The body is always open while editing;
 * the `open` attr only decides how readers first see it.
 */
export function detailsView(): NodeViewRenderer {
  return ({ node: initial, editor, getPos }) => {
    let node = initial;
    const dom = el("details", "rd-details");
    dom.open = true;
    dom.addEventListener("toggle", () => {
      if (!dom.open) dom.open = true;
    });
    const summary = document.createElement("summary");
    summary.contentEditable = "false";
    summary.addEventListener("click", (event) => event.preventDefault());
    const input = el("input", "rd-summary");
    input.type = "text";
    input.placeholder = "Summary";
    input.setAttribute("aria-label", "Summary");
    const toggle = el("button", "rd-open-toggle");
    toggle.type = "button";
    summary.appendChild(input);
    summary.appendChild(toggle);
    const body = el("div", "rd-details-body");
    dom.appendChild(summary);
    dom.appendChild(body);

    const setAttr = (name: string, value: unknown) => {
      const pos = getPos();
      if (typeof pos !== "number") return;
      editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, name, value));
    };

    const sync = () => {
      const text = (node.attrs.summary as string | null) ?? "";
      if (document.activeElement !== input && input.value !== text)
        input.value = text;
      const open = Boolean(node.attrs.open);
      toggle.setAttribute("aria-pressed", String(open));
      toggle.textContent = open ? "Starts open" : "Starts closed";
    };
    sync();

    input.addEventListener("input", () => setAttr("summary", input.value));
    input.addEventListener("blur", () => {
      if (input.value.trim() === "") {
        input.value = "Details";
        setAttr("summary", "Details");
      }
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      const pos = getPos();
      if (typeof pos === "number")
        editor
          .chain()
          .focus()
          .setTextSelection(pos + 2)
          .run();
    });
    toggle.addEventListener("click", () => setAttr("open", !node.attrs.open));

    return {
      dom,
      contentDOM: body,
      update(next) {
        if (next.type !== node.type) return false;
        node = next;
        sync();
        return true;
      },
      stopEvent: (event) => summary.contains(event.target as Node),
      ignoreMutation: (mutation) =>
        mutation.type === "selection"
          ? summary.contains(mutation.target)
          : !body.contains(mutation.target),
    };
  };
}

/** The published figure markup; alt and caption are edited from a floating bar. */
export function figureView(): NodeViewRenderer {
  return ({ node: initial }) => {
    let node = initial;
    const dom = el("figure", "rd-figure");
    dom.setAttribute("data-figure", "");
    let media: HTMLElement | null = null;
    let mediaKey = "";
    let caption: HTMLElement | null = null;

    const sync = () => {
      const src = node.attrs.src as string | null;
      const kind = node.attrs.kind === "video" ? "video" : "image";
      const key = `${kind}\n${src ?? ""}`;
      if (key !== mediaKey || !media) {
        mediaKey = key;
        media?.remove();
        if (isShowableSrc(src)) {
          if (kind === "video") {
            const video = el("video", "rd-figure-media");
            video.src = src;
            video.muted = true;
            video.loop = true;
            video.autoplay = true;
            video.playsInline = true;
            media = video;
          } else {
            const img = el("img", "rd-figure-media");
            img.src = src;
            img.loading = "lazy";
            media = img;
          }
        } else {
          media = el("div", "rd-figure-media rd-figure-missing");
          media.textContent = "No media source";
        }
        dom.insertBefore(media, dom.firstChild);
      }
      if (media instanceof HTMLImageElement)
        media.alt = (node.attrs.alt as string | null) ?? "";
      const text = (node.attrs.caption as string | null) ?? "";
      if (text) {
        caption ??= dom.appendChild(el("figcaption", "rd-figure-cap"));
        caption.textContent = text;
      } else if (caption) {
        caption.remove();
        caption = null;
      }
    };
    sync();

    return {
      dom,
      update(next) {
        if (next.type !== node.type) return false;
        node = next;
        sync();
        return true;
      },
    };
  };
}
