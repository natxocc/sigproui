import { h, signal, effect } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { Icon } from "./icon.ts";

/* ------------------------------------------------------------- sanitize -- */

/** Tags kept when sanitizing pasted/external HTML; everything else is unwrapped. */
const ALLOWED_TAGS = new Set([
  "p", "br", "b", "strong", "i", "em", "u", "s", "strike", "del",
  "ul", "ol", "li", "blockquote", "pre", "code", "a", "img", "hr",
  "h1", "h2", "h3", "h4",
]);
/** Tags dropped together with their content. */
const DROP_TAGS = new Set(["script", "style", "noscript", "iframe", "object", "embed", "link", "meta", "title", "head"]);

const safeHref = (href: string | null): string | null => {
  if (!href) return null;
  const v = href.trim().toLowerCase();
  return /^(https?:|mailto:)/.test(v) ? href : null;
};
const safeSrc = (src: string | null): string | null => {
  if (!src) return null;
  const v = src.trim().toLowerCase();
  return /^(https?:|data:image\/)/.test(v) ? src : null;
};

/**
 * Sanitize untrusted HTML with a tag/attribute allowlist: allowed tags are
 * kept (attributes stripped except `a[href]` and `img[src]`), unknown tags
 * are unwrapped (their content survives), dangerous ones are dropped.
 */
export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out = doc.createElement("div");

  const walk = (from: Node, to: Element): void => {
    from.childNodes.forEach((node) => {
      if (node.nodeType === 3) { // text
        to.appendChild(doc.createTextNode(node.textContent ?? ""));
      } else if (node.nodeType === 1) {
        const el = node as Element;
        const tag = el.tagName.toLowerCase();
        if (DROP_TAGS.has(tag)) return;
        if (ALLOWED_TAGS.has(tag)) {
          const clean = doc.createElement(tag);
          if (tag === "a") {
            const href = safeHref(el.getAttribute("href"));
            if (href) clean.setAttribute("href", href);
            else clean.setAttribute("href", "#"); // keep text, kill the link
          }
          if (tag === "img") {
            const src = safeSrc(el.getAttribute("src"));
            if (!src) return; // drop images with unsafe sources entirely
            clean.setAttribute("src", src);
            clean.setAttribute("alt", el.getAttribute("alt") ?? "");
          }
          walk(el, clean);
          to.appendChild(clean);
        } else {
          walk(el, to); // unwrap: keep content, discard the tag
        }
      }
    });
  };

  walk(doc.body, out);
  return out.innerHTML;
}

/* --------------------------------------------------------------- editor -- */

export interface EditorProps {
  /** Initial HTML (uncontrolled seed). External changes apply while unfocused. */
  value?: PropValue<string>;
  /** Fires with sanitized HTML on every change. */
  onValueChange?: (html: string) => void;
  /** Shown via CSS when the surface is empty. Plain text only. */
  placeholder?: string;
  /** Render the formatting toolbar. Default true. */
  toolbar?: PropValue<boolean>;
  /** Sanitize pasted HTML and emitted value through the allowlist. Default true. */
  sanitize?: PropValue<boolean>;
  /**
   * Handle dropped/pasted files (e.g. images): return the `src` to embed —
   * a URL from your upload endpoint, or a data URI. Without it, image files
   * are embedded as base64 data URIs.
   */
  onInsertFile?: (file: File) => Promise<string> | string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface ToolAction {
  id: string;
  icon: string;
  label: string;
  /** execCommand name whose state lights the button up (if any). */
  state?: string;
  run: () => void;
}

/**
 * Editor — lightweight rich-text surface for composing mail/chat bodies.
 * contenteditable + toolbar (bold, italic, underline, strike, lists, quote,
 * code, link, image, clear), sanitized paste (text/HTML/images) and file
 * drag & drop. Not a ProseMirror clone: no collaboration or mentions.
 *
 *   Editor({ placeholder: "Write…", onValueChange: (html) => body(html) })
 */
export function Editor(props: EditorProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as EditorProps; }
  const {
    value,
    onValueChange,
    placeholder,
    toolbar = true,
    sanitize = true,
    onInsertFile,
    class: cls,
    ...rest
  } = props as EditorProps;

  const doSanitize = (): boolean => (typeof sanitize === "function" ? (sanitize as () => boolean)() : sanitize);
  const emit = (): void => {
    if (/^<br\s*\/?$/i.test(surface.innerHTML)) surface.innerHTML = "";
    onValueChange?.(doSanitize() ? sanitizeHtml(surface.innerHTML) : surface.innerHTML);
  };

  /* -- content surface -------------------------------------------------- */

  const surface = h("div", {
    class: "sp-editor-surface",
    contenteditable: "true",
    role: "textbox",
    "aria-multiline": "true",
    ...(placeholder ? { "data-placeholder": placeholder } : {}),
    oninput: emit,
    onpaste: (e: ClipboardEvent) => handleClipboard(e),
    ondrop: (e: DragEvent) => handleDrop(e),
    ondragover: (e: DragEvent) => { e.preventDefault(); },
  }) as HTMLDivElement;

  // Seed / external updates while unfocused (never fight the caret).
  const seedEffect = (): void => {
    const v = typeof value === "function" ? (value as () => string | undefined)() : value;
    if (document.activeElement !== surface && surface.innerHTML !== (v ?? "")) {
      surface.innerHTML = v ?? "";
    }
  };

  /* -- insertion helpers ------------------------------------------------ */

  const insertHtml = (html: string): void => {
    surface.focus();
    const sel = window.getSelection();
    let range = sel && sel.rangeCount > 0 && surface.contains(sel.anchorNode) ? sel.getRangeAt(0) : null;
    if (!range) {
      // No selection inside the surface (e.g. async file insert after focus
      // loss): append at the end instead of dropping the content.
      range = document.createRange();
      range.selectNodeContents(surface);
      range.collapse(false);
    }
    range.deleteContents();
    const frag = range.createContextualFragment(html);
    const last = frag.lastChild;
    range.insertNode(frag);
    if (last) {
      const r = document.createRange();
      r.setStartAfter(last);
      r.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
    emit();
  };

  const captureRange = (): Range | null => {
    const sel = window.getSelection();
    return sel && sel.rangeCount > 0 && surface.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
  };
  const restoreRange = (range: Range | null): void => {
    if (!range) return;
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };

  /* -- files (paste / drop) ------------------------------------------------ */

  const handleFiles = async (files: File[]): Promise<void> => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return; // non-image drops are ignored in v1
    const saved = captureRange();
    const srcs: string[] = [];
    for (const file of images) {
      if (onInsertFile) {
        srcs.push(await onInsertFile(file));
      } else {
        srcs.push(await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        }));
      }
    }
    restoreRange(saved);
    insertHtml(srcs.map((src) => `<img src="${escapeHtml(src)}" alt="">`).join(""));
  };

  const handleClipboard = (e: ClipboardEvent): void => {
    e.preventDefault();
    const dt = e.clipboardData;
    if (!dt) return;
    let files = Array.from(dt.files ?? []);
    if (files.length === 0 && dt.items) {
      // Some browsers expose pasted images only through items.
      for (const item of Array.from(dt.items)) {
        if (item.kind === "file") {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
    }
    if (files.length > 0) { void handleFiles(files); return; }
    const html = dt.getData("text/html");
    const text = dt.getData("text/plain");
    if (html) insertHtml(doSanitize() ? sanitizeHtml(html) : html);
    else if (text) insertHtml(escapeHtml(text).replace(/\r?\n/g, "<br>"));
  };

  const handleDrop = (e: DragEvent): void => {
    e.preventDefault();
    const dt = e.dataTransfer;
    if (!dt) return;
    const files = Array.from(dt.files ?? []);
    if (files.length > 0) { void handleFiles(files); return; }
    const html = dt.getData("text/html");
    const text = dt.getData("text/plain");
    if (html) insertHtml(doSanitize() ? sanitizeHtml(html) : html);
    else if (text) insertHtml(escapeHtml(text).replace(/\r?\n/g, "<br>"));
  };

  /* -- toolbar ----------------------------------------------------------- */

  const cmdStates = signal<Record<string, boolean>>({});

  const exec = (command: string, arg?: string): void => {
    surface.focus();
    document.execCommand(command, false, arg);
    emit();
  };

  const fileInput = h("input", {
    type: "file",
    accept: "image/*",
    multiple: true,
    hidden: true,
    onchange: (e: Event) => {
      const input = e.target as HTMLInputElement;
      void handleFiles(Array.from(input.files ?? []));
      input.value = ""; // allow re-picking the same file
    },
  }) as HTMLInputElement;

  const actions: ToolAction[] = [
    { id: "bold", icon: "bold", label: "Bold", state: "bold", run: () => exec("bold") },
    { id: "italic", icon: "italic", label: "Italic", state: "italic", run: () => exec("italic") },
    { id: "underline", icon: "underline", label: "Underline", state: "underline", run: () => exec("underline") },
    { id: "strike", icon: "strikethrough", label: "Strikethrough", state: "strikeThrough", run: () => exec("strikeThrough") },
    { id: "ul", icon: "list", label: "Bullet list", state: "insertUnorderedList", run: () => exec("insertUnorderedList") },
    { id: "ol", icon: "list-ordered", label: "Numbered list", state: "insertOrderedList", run: () => exec("insertOrderedList") },
    { id: "quote", icon: "text-quote", label: "Quote", run: () => exec("formatBlock", "blockquote") },
    {
      id: "code",
      icon: "code",
      label: "Inline code",
      run: () => {
        const sel = window.getSelection();
        const text = sel && !sel.isCollapsed ? sel.toString() : "";
        if (text) insertHtml(`<code>${escapeHtml(text)}</code>`);
      },
    },
    {
      id: "link",
      icon: "link",
      label: "Link",
      run: () => {
        const url = window.prompt("Link URL");
        if (!url) return;
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) exec("createLink", url);
        else insertHtml(`<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
      },
    },
    { id: "image", icon: "image", label: "Image", run: () => fileInput.click() },
    { id: "clear", icon: "eraser", label: "Clear formatting", run: () => exec("removeFormat") },
  ];

  const toolButton = (action: ToolAction): Element =>
    h(
      "button",
      {
        type: "button",
        class: "sp-editor-tool",
        title: action.label,
        "aria-label": action.label,
        "aria-pressed": () => String(action.state ? (cmdStates()[action.state] ?? false) : false),
        // Keep the selection inside the editable area when clicking tools.
        onmousedown: (e: MouseEvent) => e.preventDefault(),
        onclick: () => { action.run(); syncStates(); },
      },
      Icon({ name: action.icon, size: 16 }),
    );

  const toolbarEl = h(
    "div",
    { class: "sp-editor-toolbar", role: "toolbar" },
    actions.map(toolButton),
  );

  /* -- active states (selectionchange) -------------------------------------- */

  const syncStates = (): void => {
    if (!toolbar) return;
    const next: Record<string, boolean> = {};
    for (const action of actions) {
      if (!action.state) continue;
      try {
        next[action.state] = document.queryCommandState(action.state);
      } catch {
        next[action.state] = false;
      }
    }
    cmdStates(next);
  };

  const cleanups: (() => void)[] = [];
  if (typeof window !== "undefined") {
    const onSelectionChange = (): void => {
      const sel = window.getSelection();
      if (sel && sel.anchorNode && surface.contains(sel.anchorNode)) syncStates();
    };
    document.addEventListener("selectionchange", onSelectionChange);
    cleanups.push(() => document.removeEventListener("selectionchange", onSelectionChange));

    // Seed initial content (and track later external changes while unfocused).
    effect(seedEffect);
  }

  const el = h(
    "div",
    { ...rest, class: mergeClass("sp-editor", cls) },
    [toolbar ? toolbarEl : null, surface, fileInput, ...(children as Child[])],
  );

  ((el as unknown as { _cln?: (() => void)[] })._cln ??= []).push(...cleanups);
  return el;
}