import { h, signal, effect } from "sigpro";
import { readProp } from "../core/props.ts";
import { onCleanup } from "../primitives/dom.ts";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
import { Toolbar } from "./toolbar.ts";
import { Separator } from "./separator.ts";
import { ColorPicker } from "./color-picker.ts";
import { Icon } from "./icon.ts";
import { Menu, type MenuEntry } from "./menu.ts";
import { Select } from "./select.ts";
import { ToggleGroup } from "./toggle-group.ts";
import { Tooltip } from "./tooltip.ts";
import { t } from "../lang/index.ts";

/* ------------------------------------------------------------- sanitize -- */

/** Tags kept when sanitizing pasted/external HTML; everything else is unwrapped. */
const ALLOWED_TAGS = new Set([
  "p", "br", "b", "strong", "i", "em", "u", "s", "strike", "del",
  "ul", "ol", "li", "blockquote", "pre", "code", "a", "img", "hr",
  "h1", "h2", "h3", "h4", "div", "span",
  "table", "thead", "tbody", "tfoot", "tr", "td", "th", "caption", "colgroup", "col",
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
  return /^(https?:|data:image\/|blob:)/.test(v) ? src : null;
};

/* Inline styles are filtered declaration by declaration: only formatting
   properties with safe values survive, so pasted/execCommand markup can carry
   colors, fonts and sizes without opening a CSS injection hole. */
const safeColor = (value: string): string | null => {
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3,8}$/.test(v)) return v;
  if (/^[a-z]+$/.test(v)) return v; // named color / currentColor / transparent
  if (/^(?:rgb|hsl)a?\([0-9.,%/\sdeg-]+\)$/.test(v)) return v;
  return null;
};
const safeFontFamily = (value: string): string | null => {
  const v = value.trim();
  return v && v.length <= 200 && /^[a-zA-Z0-9 ,"'_-]+$/.test(v) ? v : null;
};
const safeFontSize = (value: string): string | null => {
  const v = value.trim().toLowerCase();
  return /^(?:[0-9]+(?:\.[0-9]+)?(?:px|pt|em|rem|%)|xx?-small|small|medium|large|xx?-large|xxx-large)$/.test(v) ? v : null;
};
const safeKeyword = (re: RegExp) => (value: string): string | null => {
  const v = value.trim().toLowerCase();
  return re.test(v) ? v : null;
};
const STYLE_PROPS: Record<string, (value: string) => string | null> = {
  color: safeColor,
  "background-color": safeColor,
  "font-family": safeFontFamily,
  "font-size": safeFontSize,
  "font-weight": safeKeyword(/^(?:normal|bold|bolder|lighter|[1-9]00)$/),
  "font-style": safeKeyword(/^(?:normal|italic|oblique)$/),
  "text-decoration": safeKeyword(/^(?:none|(?:underline|line-through|overline)(?:\s+(?:underline|line-through|overline))*)$/),
  "text-align": safeKeyword(/^(?:left|center|right|justify)$/),
  "white-space": safeKeyword(/^(?:pre|pre-wrap|pre-line|normal|break-spaces)$/),
};

const sanitizeStyleAttribute = (raw: string): string => {
  const out: string[] = [];
  for (const part of raw.split(";")) {
    const i = part.indexOf(":");
    if (i < 0) continue;
    const prop = part.slice(0, i).trim().toLowerCase();
    const validator = STYLE_PROPS[prop];
    if (!validator) continue;
    const safe = validator(part.slice(i + 1));
    if (safe) out.push(`${prop}: ${safe}`);
  }
  return out.join("; ");
};

const safeDimension = (value: string | null): number | null => {
  if (!value || !/^\d{1,3}$/.test(value.trim())) return null;
  const n = parseInt(value, 10);
  return n > 1 && n <= 100 ? n : null;
};

/**
 * Sanitize untrusted HTML with a tag/attribute allowlist: allowed tags are
 * kept (styles filtered to safe formatting declarations, `a[href]`,
 * `img[src]`, table `colspan`/`rowspan`), unknown tags are unwrapped (their
 * content survives), dangerous ones are dropped.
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
          const style = el.getAttribute("style");
          if (style) {
            const safeStyle = sanitizeStyleAttribute(style);
            if (safeStyle) clean.setAttribute("style", safeStyle);
          }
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
          if (tag === "td" || tag === "th") {
            const colspan = safeDimension(el.getAttribute("colspan"));
            if (colspan) clean.setAttribute("colspan", String(colspan));
            const rowspan = safeDimension(el.getAttribute("rowspan"));
            if (rowspan) clean.setAttribute("rowspan", String(rowspan));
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
  label: PropValue<string>;
  /** execCommand name whose state lights the button up (if any). */
  state?: string;
  run: () => void;
}

const FONT_FAMILIES = [
  { value: "system-ui", label: "System" },
  { value: "Arial", label: "Arial" },
  { value: "Georgia", label: "Georgia" },
  { value: "Times New Roman", label: "Times" },
  { value: "Courier New", label: "Mono" },
];

const FONT_SIZES = [
  { value: "12", label: "12 px" },
  { value: "14", label: "14 px" },
  { value: "16", label: "16 px" },
  { value: "18", label: "18 px" },
  { value: "24", label: "24 px" },
  { value: "32", label: "32 px" },
];

/* execCommand's 1–7 fontSize maps to CSS keywords; each command value chosen
   here gets normalized to an exact px size after every edit. */
const FONT_SIZE_COMMANDS: Record<string, string> = {
  "12": "1",
  "14": "2",
  "16": "4",
  "18": "5",
  "24": "6",
  "32": "7",
};
const FONT_KEYWORD_PX: Record<string, string> = {
  "x-small": "12px",
  "small": "14px",
  "medium": "16px",
  "large": "16px",
  "x-large": "18px",
  "xx-large": "24px",
  "xxx-large": "32px",
};

const colorCanvas = (): HTMLCanvasElement | null => {
  try {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    return c;
  } catch {
    return null;
  }
};

const parseColorToHex = (value: string, fallback: string): string => {
  const s = value.trim().toLowerCase();
  if (!s) return fallback;
  if (/^#[0-9a-f]{3,8}$/.test(s)) {
    if (s.length === 4) return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
    if (s.length === 7) return s.toUpperCase();
  }
  const m = /^rgba?\(([^)]+)\)$/.exec(s);
  if (m) {
    const parts = m[1]!.split(/[\s,/]+/).filter(Boolean).map((x) => parseFloat(x));
    if (parts.length >= 4 && parts[3]! <= 0) return fallback;
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => Number.isFinite(n))) {
      return "#" + parts.slice(0, 3).map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("").toUpperCase();
    }
  }
  // Resolve arbitrary CSS colors (oklch, hsl, named…) through a 1×1 canvas.
  const canvas = colorCanvas();
  const ctx = canvas?.getContext("2d", { willReadFrequently: true });
  if (ctx) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#010203";
    ctx.fillStyle = s;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a === 0) return fallback;
    return "#" + [r ?? 0, g ?? 0, b ?? 0].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  return fallback;
};

const TABLE_PICKER_ROWS = 6;
const TABLE_PICKER_COLS = 8;
const HISTORY_LIMIT = 100;
const TYPING_COALESCE_MS = 600;

/** Curated palette for the toolbar color pickers (one row of the swatch grid). */
const EDITOR_PRESETS = [
  "#000000", "#6B7280", "#EF4444", "#F97316", "#EAB308",
  "#22C55E", "#0EA5E9", "#8B5CF6", "#EC4899",
];

/** Background picker adds a "no highlight" entry so users can revert to transparent. */
const EDITOR_BG_PRESETS = ["transparent", ...EDITOR_PRESETS];

/**
 * Editor — lightweight rich-text surface for composing mail/chat/table
 * bodies. contenteditable + toolbar (font family/size, text and background
 * color, bold/italic/underline/strike, lists, quote, code, link, image,
 * tables with context-menu formatting, undo/redo, print, clear), sanitized
 * paste and file drag & drop. Tab indents the text, navigates table cells
 * (adding a row at the end) and Escape then Tab moves focus out.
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

  const doSanitize = (): boolean => (readProp(sanitize));

  /* -- state ------------------------------------------------------------- */

  const cmdStates = signal<Record<string, boolean>>({});
  const currentFont = signal(FONT_FAMILIES[0]!.value);
  const currentSize = signal("14");
  const currentColor = signal("#000000");
  const currentBackground = signal("#FFFFFF");
  const canUndo = signal(false);
  const canRedo = signal(false);
  const tablePickerOpen = signal(false);
  const tablePickerHover = signal({ rows: 1, cols: 1 });
  const tableMenuOpen = signal(false);
  const tableMenuCell = signal<HTMLTableRowElement | HTMLTableCellElement | null>(null);

  let savedRange: Range | null = null;
  let commanding = false;
  let colorTimer = 0;
  let pendingColor: { kind: "color" | "background-color"; hex: string } | null = null;

  /* -- history ----------------------------------------------------------- */

  let history: string[] = [];
  let historyIndex = -1;
  let lastChangeAt = 0;
  let lastChangeKind: "typing" | "other" = "other";

  function syncHistoryFlags(): void {
    canUndo(historyIndex > 0);
    canRedo(historyIndex < history.length - 1);
  }

  function resetHistory(html: string): void {
    history = [html];
    historyIndex = 0;
    lastChangeKind = "other";
    lastChangeAt = 0;
    syncHistoryFlags();
  }

  function recordHistory(html: string, kind: "typing" | "other"): void {
    if (historyIndex >= 0 && history[historyIndex] === html) return;
    const now = Date.now();
    if (kind === "typing" && historyIndex >= 0 && lastChangeKind === "typing" && now - lastChangeAt < TYPING_COALESCE_MS) {
      history[historyIndex] = html;
    } else {
      history = history.slice(0, historyIndex + 1);
      history.push(html);
      if (history.length > HISTORY_LIMIT) history.shift();
      historyIndex = history.length - 1;
    }
    lastChangeKind = kind;
    lastChangeAt = now;
    syncHistoryFlags();
  }

  /* -- selection helpers ------------------------------------------------- */

  function rememberSelection(): void {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.anchorNode && surface.contains(sel.anchorNode)) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSavedSelection(focus = true): boolean {
    if (!savedRange || !surface.contains(savedRange.startContainer)) return false;
    if (focus) surface.focus();
    const sel = window.getSelection();
    if (!sel) return false;
    sel.removeAllRanges();
    sel.addRange(savedRange.cloneRange());
    return true;
  }

  function selectionElement(): HTMLElement {
    const sel = window.getSelection();
    let node: Node | null = sel?.anchorNode ?? null;
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) node = sel.getRangeAt(0).commonAncestorContainer;
    let el: Element | null = node ? (node.nodeType === 1 ? (node as Element) : node.parentElement) : null;
    if (!el || !surface.contains(el)) el = surface;
    return el as HTMLElement;
  }

  function inlineStyleValue(el: HTMLElement, prop: "fontFamily" | "fontSize"): string {
    let n: HTMLElement | null = el;
    while (n && n !== surface) {
      const v = n.style[prop];
      if (v) return v;
      n = n.parentElement;
    }
    return "";
  }

  function normalizeInlineFontSizes(): void {
    surface.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
      const fs = el.style.fontSize;
      if (!fs) return;
      const mapped = FONT_KEYWORD_PX[fs.toLowerCase()];
      if (mapped) el.style.fontSize = mapped;
    });
  }

  /* -- surface (declared before emit/key handlers close over it) ---------- */

  const surface = h("div", {
    class: "sp-editor-surface",
    contenteditable: "true",
    role: "textbox",
    "aria-multiline": "true",
    ...(placeholder ? { "data-placeholder": placeholder } : {}),
    oninput: () => emit(commanding ? "other" : "typing"),
    onpaste: (e: ClipboardEvent) => handleClipboard(e),
    ondrop: (e: DragEvent) => handleDrop(e),
    ondragover: (e: DragEvent) => { e.preventDefault(); },
    onkeydown: (e: KeyboardEvent) => handleKeyDown(e),
    oncontextmenu: (e: MouseEvent) => handleContextMenu(e),
  }) as HTMLDivElement;

  /* -- emit / restore ---------------------------------------------------- */

  function emit(kind: "typing" | "other" | null = "other"): void {
    normalizeInlineFontSizes();
    if (/^<br\s*\/?$/i.test(surface.innerHTML)) surface.innerHTML = "";
    const html = surface.innerHTML;
    if (kind !== null) recordHistory(html, kind);
    onValueChange?.(doSanitize() ? sanitizeHtml(html) : html);
  }

  function restoreSnapshot(html: string): void {
    surface.innerHTML = html;
    normalizeInlineFontSizes();
    surface.focus();
    const range = document.createRange();
    range.selectNodeContents(surface);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    savedRange = range.cloneRange();
    lastChangeKind = "other";
    lastChangeAt = 0;
    const out = surface.innerHTML;
    onValueChange?.(doSanitize() ? sanitizeHtml(out) : out);
    syncStates();
  }

  function undo(): void {
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreSnapshot(history[historyIndex]!);
    syncHistoryFlags();
  }

  function redo(): void {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    restoreSnapshot(history[historyIndex]!);
    syncHistoryFlags();
  }

  /* -- commands ---------------------------------------------------------- */

  function withSelection(fn: () => void): void {
    if (!restoreSavedSelection(true)) surface.focus();
    commanding = true;
    try {
      fn();
    } finally {
      commanding = false;
    }
    rememberSelection();
    emit("other");
    lastChangeKind = "other";
    lastChangeAt = 0;
    syncStates();
  }

  function exec(command: string, arg?: string): void {
    withSelection(() => {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand(command, false, arg);
    });
  }

  function applyStyledCommand(fn: () => void): void {
    withSelection(() => {
      document.execCommand("styleWithCSS", false, "true");
      fn();
    });
  }

  function refocusAfterMenu(): void {
    const restore = (): void => {
      if (document.activeElement !== surface && !restoreSavedSelection(true)) return;
      syncStates();
    };
    requestAnimationFrame(restore);
    window.setTimeout(restore, 0);
  }

  function applyFontFamily(family: string): void {
    applyStyledCommand(() => document.execCommand("fontName", false, family));
    refocusAfterMenu();
  }

  function applyFontSize(size: string): void {
    const command = FONT_SIZE_COMMANDS[size];
    if (!command) return;
    applyStyledCommand(() => document.execCommand("fontSize", false, command));
    refocusAfterMenu();
  }

  function applyColorNow(kind: "color" | "background-color", hex: string): void {
    applyStyledCommand(() => {
      if (kind === "color") {
        document.execCommand("foreColor", false, hex);
      } else {
        const ok = document.execCommand("hiliteColor", false, hex);
        if (!ok) document.execCommand("backColor", false, hex);
      }
    });
  }

  function flushPendingColor(): void {
    if (colorTimer) {
      window.clearTimeout(colorTimer);
      colorTimer = 0;
    }
    const pending = pendingColor;
    pendingColor = null;
    if (pending) applyColorNow(pending.kind, pending.hex);
  }

  function scheduleColor(kind: "color" | "background-color", hex: string): void {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && active.closest(".sp-color-picker-panel")) {
      // Typing a hex literal shouldn't yank focus to the surface on every
      // valid prefix: defer until the input blurs or a short pause.
      pendingColor = { kind, hex };
      window.clearTimeout(colorTimer);
      colorTimer = window.setTimeout(flushPendingColor, 600) as unknown as number;
      active.addEventListener("blur", () => { if (pendingColor) flushPendingColor(); }, { once: true });
      return;
    }
    if (pendingColor) flushPendingColor();
    applyColorNow(kind, hex);
  }

  /* -- insertion helpers ------------------------------------------------- */

  function insertHtml(html: string): Node[] {
    surface.focus();
    const sel = window.getSelection();
    let range: Range | null = sel && sel.rangeCount > 0 && sel.anchorNode && surface.contains(sel.anchorNode) ? sel.getRangeAt(0) : null;
    if (!range && savedRange && surface.contains(savedRange.startContainer)) {
      sel?.removeAllRanges();
      sel?.addRange(savedRange.cloneRange());
      range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
    }
    if (!range) {
      range = document.createRange();
      range.selectNodeContents(surface);
      range.collapse(false);
    }
    range.deleteContents();
    const frag = range.createContextualFragment(html);
    const nodes = Array.from(frag.childNodes);
    const last = frag.lastChild;
    range.insertNode(frag);
    if (last) {
      const r = document.createRange();
      r.setStartAfter(last);
      r.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(r);
      savedRange = r.cloneRange();
    }
    emit("other");
    lastChangeKind = "other";
    lastChangeAt = 0;
    syncStates();
    return nodes;
  }

  function captureRange(): Range | null {
    const sel = window.getSelection();
    return sel && sel.rangeCount > 0 && sel.anchorNode && surface.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
  }

  function restoreRange(range: Range | null): void {
    if (!range) return;
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }

  /* -- files (paste / drop) ------------------------------------------------ */

  async function handleFiles(files: File[]): Promise<void> {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return; // non-image drops are ignored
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
  }

  /** Inserts the HTML/text payload of a paste or drop transfer. */
  function insertTransfer(dt: DataTransfer): void {
    const html = dt.getData("text/html");
    const text = dt.getData("text/plain");
    if (html) insertHtml(doSanitize() ? sanitizeHtml(html) : html);
    else if (text) insertHtml(escapeHtml(text).replace(/\r?\n/g, "<br>"));
  }

  function handleClipboard(e: ClipboardEvent): void {
    e.preventDefault();
    const dt = e.clipboardData;
    if (!dt) return;
    const files = Array.from(dt.files ?? []);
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
    insertTransfer(dt);
  }

  function handleDrop(e: DragEvent): void {
    e.preventDefault();
    const dt = e.dataTransfer;
    if (!dt) return;
    const files = Array.from(dt.files ?? []);
    if (files.length > 0) { void handleFiles(files); return; }
    insertTransfer(dt);
  }

  /* -- table helpers ------------------------------------------------------ */

  function makeCell(asHeader: boolean): HTMLTableCellElement {
    const cell = document.createElement(asHeader ? "th" : "td");
    cell.appendChild(document.createElement("br"));
    return cell;
  }

  function createRowLike(row: HTMLTableRowElement): HTMLTableRowElement {
    const newRow = document.createElement("tr");
    for (const cell of Array.from(row.cells)) newRow.appendChild(makeCell(cell.tagName === "TH"));
    return newRow;
  }

  function placeCaretInCell(cell: HTMLTableCellElement, atEnd = false): void {
    surface.focus();
    const range = document.createRange();
    const last = cell.lastChild;
    if (atEnd && last instanceof Element && last.tagName === "BR") {
      range.setStartBefore(last);
      range.collapse(true);
    } else {
      range.selectNodeContents(cell);
      range.collapse(!atEnd);
    }
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    savedRange = range.cloneRange();
    syncStates();
  }

  function currentCell(): HTMLTableCellElement | null {
    const sel = window.getSelection();
    const node = sel?.anchorNode;
    if (!node) return null;
    const el = node.nodeType === 1 ? (node as Element) : node.parentElement;
    const cell = el?.closest("td, th");
    return cell && surface.contains(cell) ? (cell as HTMLTableCellElement) : null;
  }

  /** Move to the next/previous cell; at the last cell Tab adds a row. */
  function moveTableCell(cell: HTMLTableCellElement, back: boolean): boolean {
    const table = cell.closest("table");
    if (!(table instanceof HTMLTableElement)) return false;
    let cells = Array.from(table.querySelectorAll<HTMLTableCellElement>("td, th"));
    const idx = cells.indexOf(cell);
    if (idx < 0) return false;

    if (!back && idx === cells.length - 1) {
      const lastRow = table.rows[table.rows.length - 1];
      if (lastRow) {
        const newRow = createRowLike(lastRow);
        (lastRow.parentElement ?? table).appendChild(newRow);
        emit("other");
        cells = Array.from(table.querySelectorAll<HTMLTableCellElement>("td, th"));
      }
    }
    const nextIdx = back ? idx - 1 : idx + 1;
    if (nextIdx < 0) return false; // Shift+Tab on the first cell leaves the editor
    const next = cells[nextIdx];
    if (!next) return false;
    placeCaretInCell(next, back);
    return true;
  }

  function insertTable(rows: number, cols: number): void {
    tablePickerOpen(false);
    const rowHtml = `<tr>${"<td><br></td>".repeat(cols)}</tr>`;
    const tableHtml = `<table><tbody>${rowHtml.repeat(rows)}</tbody></table><p><br></p>`;
    // Insert after the current paragraph block so the table is never nested
    // inside a <p> (invalid HTML the browser would have to restructure).
    const sel = window.getSelection();
    let range: Range | null =
      sel && sel.rangeCount > 0 && sel.anchorNode && surface.contains(sel.anchorNode)
        ? sel.getRangeAt(0).cloneRange()
        : savedRange && surface.contains(savedRange.startContainer)
          ? savedRange.cloneRange()
          : null;
    if (range) {
      let node: Node | null = range.startContainer;
      let block: Element | null = null;
      while (node && node !== surface) {
        if (node.nodeType === 1) {
          const el = node as Element;
          const tag = el.tagName;
          if (tag === "TD" || tag === "TH") break;
          if (/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|PRE)$/.test(tag)) {
            block = el;
            break;
          }
        }
        node = node.parentNode;
      }
      if (block) {
        const after = document.createRange();
        after.setStartAfter(block);
        after.collapse(true);
        range = after;
      }
      surface.focus();
      sel?.removeAllRanges();
      sel?.addRange(range);
      savedRange = range.cloneRange();
    }
    const inserted = insertHtml(tableHtml);
    const table = inserted.find((n): n is HTMLElement => n instanceof HTMLElement && n.tagName === "TABLE");
    const firstCell = table?.querySelector<HTMLTableCellElement>("td, th") ?? null;
    if (firstCell) placeCaretInCell(firstCell, false);
  }

  function tableMenuItems(): MenuEntry[] {
    const cell = tableMenuCell();
    if (!(cell instanceof HTMLTableCellElement)) return [];
    const table = cell.closest("table");
    if (!(table instanceof HTMLTableElement)) return [];
    const row = cell.parentElement instanceof HTMLTableRowElement ? cell.parentElement : null;
    return [
      { label: t("sp.insertRowAbove"), onSelect: () => tableAction(cell, "row-above") },
      { label: t("sp.insertRowBelow"), onSelect: () => tableAction(cell, "row-below") },
      { label: t("sp.deleteRow"), disabled: table.rows.length <= 1, onSelect: () => tableAction(cell, "row-delete") },
      "-",
      { label: t("sp.insertColumnLeft"), onSelect: () => tableAction(cell, "col-left") },
      { label: t("sp.insertColumnRight"), onSelect: () => tableAction(cell, "col-right") },
      { label: t("sp.deleteColumn"), disabled: (row?.cells.length ?? 1) <= 1, onSelect: () => tableAction(cell, "col-delete") },
      "-",
      { label: t("sp.deleteTable"), onSelect: () => tableAction(cell, "table-delete") },
    ];
  }

  type TableAction = "row-above" | "row-below" | "row-delete" | "col-left" | "col-right" | "col-delete" | "table-delete";

  function tableAction(cell: HTMLTableCellElement, action: TableAction): void {
    const table = cell.closest("table");
    if (!(table instanceof HTMLTableElement)) return;
    const row = cell.parentElement instanceof HTMLTableRowElement ? cell.parentElement : null;
    if (!row) return;
    const colIdx = cell.cellIndex;
    let focusTarget: HTMLTableCellElement | null = null;

    switch (action) {
      case "row-above": {
        const newRow = createRowLike(row);
        row.parentElement?.insertBefore(newRow, row);
        focusTarget = (newRow.cells[Math.min(colIdx, newRow.cells.length - 1)] as HTMLTableCellElement | undefined) ?? null;
        break;
      }
      case "row-below": {
        const newRow = createRowLike(row);
        row.parentElement?.insertBefore(newRow, row.nextSibling);
        focusTarget = (newRow.cells[Math.min(colIdx, newRow.cells.length - 1)] as HTMLTableCellElement | undefined) ?? null;
        break;
      }
      case "row-delete": {
        if (table.rows.length <= 1) return;
        const neighbour = (row.nextElementSibling ?? row.previousElementSibling) as HTMLTableRowElement | null;
        row.remove();
        if (neighbour) focusTarget = (neighbour.cells[Math.min(colIdx, neighbour.cells.length - 1)] as HTMLTableCellElement | undefined) ?? null;
        break;
      }
      case "col-left":
      case "col-right": {
        const at = action === "col-left" ? colIdx : colIdx + 1;
        for (const r of Array.from(table.rows)) {
          const newCell = makeCell(r.cells[colIdx]?.tagName === "TH");
          r.insertBefore(newCell, r.cells[at] ?? null);
          if (r === row) focusTarget = newCell;
        }
        break;
      }
      case "col-delete": {
        const maxCols = Math.max(...Array.from(table.rows).map((r) => r.cells.length));
        if (maxCols <= 1) return;
        for (const r of Array.from(table.rows)) r.cells[colIdx]?.remove();
        focusTarget = (row.cells[Math.min(colIdx, row.cells.length - 1)] as HTMLTableCellElement | undefined) ?? null;
        break;
      }
      case "table-delete": {
        table.remove();
        break;
      }
    }

    if (focusTarget) {
      placeCaretInCell(focusTarget, false);
    } else {
      surface.focus();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !sel.anchorNode || !surface.contains(sel.anchorNode)) {
        const range = document.createRange();
        range.selectNodeContents(surface);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
        savedRange = range.cloneRange();
      } else {
        rememberSelection();
      }
    }
    emit("other");
    lastChangeKind = "other";
    lastChangeAt = 0;
    syncStates();
  }

  function handleContextMenu(e: MouseEvent): void {
    const target = e.target as Element | null;
    const cell = target?.closest?.("td, th") as HTMLTableCellElement | null;
    if (!cell || !surface.contains(cell)) return; // let the native menu open outside tables
    e.preventDefault();
    tableMenuCell(cell);
    rememberSelection();
    tableMenuPoint.x = e.clientX;
    tableMenuPoint.y = e.clientY;
    tableMenuOpen(true);
  }

  /* -- keyboard ----------------------------------------------------------- */

  let escapeArmed = false;

  function handleKeyDown(e: KeyboardEvent): void {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === "z") {
      escapeArmed = false;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && key === "y") {
      escapeArmed = false;
      e.preventDefault();
      redo();
      return;
    }
    if (e.key === "Escape") {
      escapeArmed = true;
      return;
    }
    if (e.key !== "Tab") {
      escapeArmed = false;
      return;
    }
    if (escapeArmed) {
      escapeArmed = false;
      return; // let the browser move focus out of the editor
    }
    const cell = currentCell();
    if (cell) {
      if (moveTableCell(cell, e.shiftKey)) e.preventDefault();
      return;
    }
    if (e.shiftKey) return; // Shift+Tab leaves the editor
    e.preventDefault();
    exec("insertText", "\t");
  }

  /* -- toolbar ------------------------------------------------------------ */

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

  const stateActions: ToolAction[] = [
    { id: "bold", icon: "bold", label: t("sp.bold"), state: "bold", run: () => exec("bold") },
    { id: "italic", icon: "italic", label: t("sp.italic"), state: "italic", run: () => exec("italic") },
    { id: "underline", icon: "underline", label: t("sp.underline"), state: "underline", run: () => exec("underline") },
    { id: "strike", icon: "strikethrough", label: t("sp.strikeThrough"), state: "strikeThrough", run: () => exec("strikeThrough") },
    { id: "ul", icon: "list", label: t("sp.bulletList"), state: "insertUnorderedList", run: () => exec("insertUnorderedList") },
    { id: "ol", icon: "list-ordered", label: t("sp.numberedList"), state: "insertOrderedList", run: () => exec("insertOrderedList") },
  ];

  const plainActions: ToolAction[] = [
    { id: "quote", icon: "text-quote", label: t("sp.quote"), run: () => exec("formatBlock", "blockquote") },
    {
      id: "code",
      icon: "code",
      label: t("sp.inlineCode"),
      run: () => {
        const sel = window.getSelection();
        const text = sel && !sel.isCollapsed ? sel.toString() : "";
        if (text) insertHtml(`<code>${escapeHtml(text)}</code>`);
      },
    },
    {
      id: "link",
      icon: "link",
      label: t("sp.link"),
      run: () => {
        const url = window.prompt(t("sp.linkPrompt")());
        if (!url) return;
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) exec("createLink", url);
        else insertHtml(`<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
      },
    },
    { id: "image", icon: "image", label: t("sp.image"), run: () => fileInput.click() },
    { id: "clear", icon: "eraser", label: t("sp.clearFormatting"), run: () => exec("removeFormat") },
  ];

  const actions: ToolAction[] = [...stateActions, ...plainActions];

  const withTooltip = (trigger: Element, label: PropValue<string>): Element =>
    Tooltip({ trigger }, label);

  const makeToolButtonEl = (opts: {
    icon: string;
    label: PropValue<string>;
    onclick: (e: MouseEvent) => void;
    disabled?: () => boolean;
  }): HTMLButtonElement =>
    h(
      "button",
      {
        type: "button",
        class: "sp-editor-tool",
        "aria-label": opts.label,
        disabled: opts.disabled,
        onmousedown: (e: MouseEvent) => e.preventDefault(),
        onclick: opts.onclick,
      },
      Icon({ name: opts.icon, size: 16 }),
    ) as HTMLButtonElement;

  const makeToolButton = (opts: {
    icon: string;
    label: PropValue<string>;
    onclick: (e: MouseEvent) => void;
    disabled?: () => boolean;
  }): Element => withTooltip(makeToolButtonEl(opts), opts.label);

  const stateValues = (): string[] =>
    stateActions.filter((a) => a.state && cmdStates()[a.state]).map((a) => a.id);

  const stateGroup = ToggleGroup({
    multiple: true,
    class: "sp-editor-state-group",
    itemClass: "sp-editor-tool",
    items: stateActions.map((action) => ({
      value: action.id,
      label: Icon({ name: action.icon, size: 16 }),
      ariaLabel: action.label,
      tooltip: action.label,
    })),
    value: stateValues,
    onmousedown: (e: MouseEvent) => e.preventDefault(),
    onValueChange: (values) => {
      const current = new Set(stateValues());
      const changed =
        values.find((v) => !current.has(v)) ??
        stateValues().find((v) => !values.includes(v));
      if (changed) stateActions.find((a) => a.id === changed)?.run();
    },
  });

  /* font family / size selects */

  const fontSelect = withTooltip(
    Select({
      items: FONT_FAMILIES,
      value: () => currentFont(),
      onValueChange: (v) => {
        const next = String(v);
        currentFont(next);
        applyFontFamily(next);
      },
      size: "sm",
      class: "sp-editor-font",
      "aria-label": t("sp.fontFamily"),
    }),
    t("sp.fontFamily"),
  );

  const sizeSelect = withTooltip(
    Select({
      items: FONT_SIZES,
      value: () => currentSize(),
      onValueChange: (v) => {
        const next = String(v);
        currentSize(next);
        applyFontSize(next);
      },
      size: "sm",
      class: "sp-editor-size",
      "aria-label": t("sp.fontSize"),
    }),
    t("sp.fontSize"),
  );

  /* color pickers (compact triggers: icon + swatch dot) */

  const makeColorPicker = (
    kind: "color" | "background-color",
    icon: string,
    label: PropValue<string>,
    read: () => string,
    write: (hex: string) => void,
  ): Element => {
    const picker = ColorPicker({
      size: "sm",
      mode: "palette",
      presets: kind === "background-color" ? EDITOR_BG_PRESETS : EDITOR_PRESETS,
      class: "sp-editor-color-trigger",
      "aria-label": label,
      value: read,
      onValueChange: (hex: string) => {
        write(hex);
        scheduleColor(kind, hex);
      },
    });
    const group = h("span", { class: "sp-editor-color" }, [
      h("span", { class: "sp-editor-color-icon", "aria-hidden": "true" }, Icon({ name: icon, size: 13 })),
      picker,
    ]);
    return withTooltip(group, label);
  };

  const textColorPicker = makeColorPicker(
    "color", "baseline", t("sp.textColor"), () => currentColor(), (hex) => currentColor(hex),
  );
  const backgroundPicker = makeColorPicker(
    "background-color", "paint-bucket", t("sp.backgroundColor"), () => currentBackground(), (hex) => currentBackground(hex),
  );

  /* table picker */

  const tableGuard = createDismissGuard();
  const tableButtonEl = makeToolButtonEl({
    icon: "table",
    label: t("sp.insertTable"),
    onclick: () => {
      if (tableGuard.recent()) return;
      tablePickerOpen(!tablePickerOpen());
    },
  });
  const tableButton = withTooltip(tableButtonEl, t("sp.insertTable"));

  const tableGridCells: Element[] = [];
  for (let r = 1; r <= TABLE_PICKER_ROWS; r++) {
    for (let c = 1; c <= TABLE_PICKER_COLS; c++) {
      tableGridCells.push(
        h("button", {
          type: "button",
          class: () => {
            const cur = tablePickerHover();
            return "sp-editor-table-cell" + (r <= cur.rows && c <= cur.cols ? " is-active" : "");
          },
          "data-r": r,
          "data-c": c,
          tabindex: "-1",
          "aria-label": t("sp.rowsByCols", { rows: r, cols: c }),
        }),
      );
    }
  }

  let pickerDragging = false;
  let tablePickerPoint = { rows: 1, cols: 1 };

  const hoverFromEvent = (e: PointerEvent): { rows: number; cols: number } | null => {
    const target = (e.target as Element | null)?.closest?.("button[data-r]") as HTMLButtonElement | null;
    if (!target) return null;
    const rows = Number(target.dataset.r);
    const cols = Number(target.dataset.c);
    if (!rows || !cols) return null;
    tablePickerPoint = { rows, cols };
    tablePickerHover(tablePickerPoint);
    return tablePickerPoint;
  };

  const tablePickerEl = h(
    "div",
    {
      class: "sp-editor-table-picker",
      role: "dialog",
      "aria-label": t("sp.insertTable"),
      tabindex: "-1",
      onkeydown: (e: KeyboardEvent) => {
        const cur = tablePickerHover();
        let next = cur;
        if (e.key === "ArrowRight") next = { rows: cur.rows, cols: Math.min(TABLE_PICKER_COLS, cur.cols + 1) };
        else if (e.key === "ArrowLeft") next = { rows: cur.rows, cols: Math.max(1, cur.cols - 1) };
        else if (e.key === "ArrowDown") next = { rows: Math.min(TABLE_PICKER_ROWS, cur.rows + 1), cols: cur.cols };
        else if (e.key === "ArrowUp") next = { rows: Math.max(1, cur.rows - 1), cols: cur.cols };
        else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          insertTable(cur.rows, cur.cols);
          return;
        } else return;
        e.preventDefault();
        tablePickerPoint = next;
        tablePickerHover(next);
      },
    },
    [
      h(
        "div",
        {
          class: "sp-editor-table-grid",
          onpointerdown: (e: PointerEvent) => {
            const cell = hoverFromEvent(e);
            if (!cell) return;
            e.preventDefault();
            pickerDragging = true;
          },
          onpointerover: (e: PointerEvent) => {
            if (pickerDragging) hoverFromEvent(e);
            else hoverFromEvent(e);
          },
          onpointermove: (e: PointerEvent) => {
            if (pickerDragging) hoverFromEvent(e);
          },
          onpointerleave: () => {
            if (!pickerDragging) {
              tablePickerPoint = { rows: 1, cols: 1 };
              tablePickerHover(tablePickerPoint);
            }
          },
        },
        tableGridCells,
      ),
      h("div", { class: "sp-editor-table-size" }, () => `${tablePickerHover().rows} × ${tablePickerHover().cols}`),
    ],
  );

  const onWindowPointerUp = (): void => {
    if (!pickerDragging) return;
    pickerDragging = false;
    insertTable(tablePickerPoint.rows, tablePickerPoint.cols);
  };
  if (typeof window !== "undefined") window.addEventListener("pointerup", onWindowPointerUp);

  const disposeTablePicker = createFloating({
    open: () => tablePickerOpen(),
    onClose: () => tablePickerOpen(false),
    onOutside: () => {
      tableGuard.mark();
      tablePickerOpen(false);
    },
    content: tablePickerEl as HTMLElement,
    anchor: tableButtonEl,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    focusOnOpen: true,
    guard: tableGuard,
  });

  /* table context menu */

  const tableMenuPoint = { x: 0, y: 0 };
  const tableMenuEl = Menu({
    items: tableMenuItems,
    framed: true,
    size: "sm",
    onSelect: () => tableMenuOpen(false),
  }) as HTMLElement;

  const disposeTableMenu = createFloating({
    open: () => tableMenuOpen(),
    onClose: () => tableMenuOpen(false),
    content: tableMenuEl,
    point: () => tableMenuPoint,
    focusOnOpen: true,
  });

  /* print */

  function printDocument(): void {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.setAttribute("tabindex", "-1");
    iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
    document.body.appendChild(iframe);
    const win = iframe.contentWindow;
    const doc = iframe.contentDocument;
    if (!win || !doc) {
      iframe.remove();
      return;
    }
    const styles = Array.from(document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('link[rel="stylesheet"], style'))
      .map((node) => {
        if (node.tagName === "LINK") return `<link rel="stylesheet" href="${escapeHtml((node as HTMLLinkElement).href)}">`;
        return node.outerHTML;
      })
      .join("\n");
    const body = sanitizeHtml(surface.innerHTML);
    doc.open();
    doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>Print</title>${styles}<style>
      @page { margin: 16mm; }
      html, body { margin: 0; padding: 0; background: #fff; color: #000; }
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .sp-editor-surface { min-height: 0; max-height: none; overflow: visible; padding: 0; font-family: var(--sp-font-sans); font-size: 0.875rem; line-height: 1.55; white-space: pre-wrap; }
    </style></head><body><div class="sp-editor-surface">${body}</div></body></html>`);
    doc.close();
    let printed = false;
    const go = (): void => {
      if (printed) return;
      printed = true;
      try {
        win.focus();
        win.print();
      } catch { /* ignore print failures */ }
      win.addEventListener("afterprint", () => iframe.remove(), { once: true });
      window.setTimeout(() => iframe.remove(), 3000);
    };
    win.addEventListener("load", () => window.setTimeout(go, 120), { once: true });
    window.setTimeout(go, 900);
  }

  const undoButton = makeToolButton({ icon: "undo-2", label: t("sp.undo"), onclick: () => undo(), disabled: () => !canUndo() });
  const redoButton = makeToolButton({ icon: "redo-2", label: t("sp.redo"), onclick: () => redo(), disabled: () => !canRedo() });
  const printButton = makeToolButton({ icon: "printer", label: t("sp.print"), onclick: () => printDocument() });

  const sep = (): Element =>
    Separator({
      orientation: "vertical",
      decorative: true,
      "aria-hidden": "true",
    });

  const toolbarEl = Toolbar(
    {
      class: "sp-editor-toolbar",
      role: "toolbar",
      "aria-label": t("sp.formatting"),
      // Keep the selection in the editable surface when using toolbar controls.
      onmousedown: (e: MouseEvent) => e.preventDefault(),
    },
    [
      Toolbar({ group: true }, [fontSelect, sizeSelect]),
      sep(),
      Toolbar({ group: true }, [textColorPicker, backgroundPicker]),
      sep(),
      stateGroup,
      sep(),
      Toolbar({ group: true }, [
        ...plainActions.slice(0, 4).map((action) =>
          makeToolButton({ icon: action.icon, label: action.label, onclick: () => action.run() }),
        ),
        tableButton,
      ]),
      sep(),
      Toolbar({ group: true }, [undoButton, redoButton, printButton]),
      sep(),
      Toolbar({ group: true }, [
        (() => {
          const clear = plainActions[4]!;
          return makeToolButton({ icon: clear.icon, label: clear.label, onclick: () => clear.run() });
        })(),
      ]),
    ],
  );

  /* -- active states (selectionchange) -------------------------------------- */

  function syncStates(): void {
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

    const el = selectionElement();
    const cs = window.getComputedStyle(el);
    const inlineFamily = inlineStyleValue(el, "fontFamily");
    const rawFamily = (inlineFamily || cs.fontFamily || "").split(",")[0]!.replace(/["']/g, "").trim();
    const fontMatch = FONT_FAMILIES.find((f) => f.value.toLowerCase() === rawFamily.toLowerCase());
    currentFont(fontMatch ? fontMatch.value : FONT_FAMILIES[0]!.value);

    const rawPx = parseFloat(cs.fontSize);
    const px = Number.isFinite(rawPx) ? rawPx : 14;
    const sizeMatch = FONT_SIZES.find((s) => Math.abs(Number(s.value) - px) < 0.75);
    currentSize(sizeMatch ? sizeMatch.value : "");

    currentColor(parseColorToHex(cs.color, "#000000"));
    currentBackground(parseColorToHex(cs.backgroundColor, "#FFFFFF"));
  }

  /* -- lifecycle ---------------------------------------------------------- */

  const cleanups: (() => void)[] = [];
  if (typeof window !== "undefined") {
    const onSelectionChange = (): void => {
      const sel = window.getSelection();
      if (sel && sel.anchorNode && surface.contains(sel.anchorNode)) {
        rememberSelection();
        syncStates();
      }
    };
    document.addEventListener("selectionchange", onSelectionChange);
    cleanups.push(() => document.removeEventListener("selectionchange", onSelectionChange));
    cleanups.push(() => window.removeEventListener("pointerup", onWindowPointerUp));
    cleanups.push(disposeTablePicker);
    cleanups.push(disposeTableMenu);
    cleanups.push(() => {
      if (colorTimer) window.clearTimeout(colorTimer);
    });

    // Seed initial content and track external value changes while unfocused.
    let seeded = false;
    const seedEffect = (): void => {
      const v = readProp(value);
      const next = v ?? "";
      if (document.activeElement !== surface && surface.innerHTML !== next) {
        surface.innerHTML = next;
        resetHistory(surface.innerHTML);
        seeded = true;
      }
    };
    const stopSeed = effect(seedEffect);
    cleanups.push(stopSeed);
    if (!seeded) resetHistory(surface.innerHTML);
    syncStates();
  }

  const el = h(
    "div",
    { ...rest, class: mergeClass("sp-editor", cls) },
    [toolbar ? toolbarEl : null, surface, fileInput, ...(children as Child[])],
  );

  onCleanup(el, ...cleanups);
  return el;
}
