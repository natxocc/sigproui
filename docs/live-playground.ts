import { h, mount, signal } from "sigpro";
import * as sigpro from "sigpro";
import * as ui from "../src/index.ts";
import { Button, Combobox, Tooltip } from "../src/index.ts";

const SCOPE: Record<string, unknown> = {
  ...sigpro,
  ...ui,
  h,
};

const SCOPE_KEYS = Object.keys(SCOPE);
const SCOPE_VALUES = Object.values(SCOPE);

function normalizeResult(value: unknown): Node | null {
  if (value == null || value === false) return null;
  if (typeof value === "string" || typeof value === "number") {
    return h("div", { class: "demo-desc" }, String(value)) as unknown as Node;
  }
  if (Array.isArray(value)) {
    return h("div", { style: "display:contents" }, ...(value as any[])) as unknown as Node;
  }
  if (value instanceof Node) return value;
  return h("pre", { class: "demo-code" }, String(value)) as unknown as Node;
}

function escapeHtml(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatJs(code: string): string {
  const out: string[] = [];
  let indent = 0;
  let inStr: string | null = null;
  let inBlockComment = false;
  let escape = false;
  const raw = code.replace(/\r\n?/g, "\n").split("\n");

  for (const line of raw) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (out.length && out[out.length - 1] !== "") out.push("");
      continue;
    }

    let dedent = 0;
    if (!inStr && !inBlockComment) {
      const lead = trimmed.match(/^[}\]]+/)?.[0] ?? "";
      dedent = Math.min(indent, lead.length);
    }
    out.push("  ".repeat(Math.max(0, indent - dedent)) + trimmed);

    let inLineComment = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i]!;
      const next = trimmed[i + 1];
      if (inLineComment) break;
      if (inBlockComment) {
        if (ch === "*" && next === "/") { inBlockComment = false; i++; }
        continue;
      }
      if (inStr) {
        if (escape) { escape = false; continue; }
        if (ch === "\\") { escape = true; continue; }
        if (ch === inStr) { inStr = null; continue; }
        continue;
      }
      if (ch === "/" && next === "/") { inLineComment = true; break; }
      if (ch === "/" && next === "*") { inBlockComment = true; i++; continue; }
      if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
      if (ch === "{" || ch === "[") indent++;
      if (ch === "}" || ch === "]") indent = Math.max(0, indent - 1);
    }
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

export function highlightJs(src: string): string {
  const out: string[] = [];
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|of|in|new|try|catch|finally|throw|async|await|import|from|export|default|switch|case|break|continue|true|false|null|undefined|typeof|instanceof|this)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Z][A-Za-z0-9_]*)\b|\b([a-zA-Z_$][\w$]*)(?=\s*\()|([{}()\[\].,;:+\-*/%<>=!?&|])/g;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > i) out.push(escapeHtml(src.slice(i, m.index)));
    const tok = m[0];
    if (m[1]) out.push(`<span class="tok-comment">${escapeHtml(tok)}</span>`);
    else if (m[2]) out.push(`<span class="tok-string">${escapeHtml(tok)}</span>`);
    else if (m[3]) out.push(`<span class="tok-keyword">${escapeHtml(tok)}</span>`);
    else if (m[4]) out.push(`<span class="tok-number">${escapeHtml(tok)}</span>`);
    else if (m[5]) out.push(`<span class="tok-const">${escapeHtml(tok)}</span>`);
    else if (m[6]) out.push(`<span class="tok-fn">${escapeHtml(tok)}</span>`);
    else if (m[7]) out.push(`<span class="tok-punc">${escapeHtml(tok)}</span>`);
    else out.push(escapeHtml(tok));
    i = re.lastIndex;
  }
  if (i < src.length) out.push(escapeHtml(src.slice(i)));
  return out.join("") + "\n";
}

/* ------------------------------------------------------------------ UI -- */

const ICON = (...paths: Element[]): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    ...paths,
  );

const ICON_COPY = (): Element =>
  ICON(
    h("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }),
    h("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }),
  );

const ICON_FORMAT = (): Element =>
  ICON(
    h("path", {
      d: "m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z",
    }),
    h("path", { d: "M5 3v4M3 5h4M19 17v4M17 19h4" }),
  );

const ICON_RUN = (): Element =>
  ICON(h("path", { d: "m6 3 14 9-14 9V3Z" }));

const ICON_AUTO_RUN = (): Element =>
  ICON(h("polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" }));

const ICON_RESET = (): Element =>
  ICON(
    h("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }),
    h("path", { d: "M3 3v5h5" }),
  );

const ICON_FULLSCREEN = (): Element =>
  ICON(
    h("path", { d: "M8 3H5a2 2 0 0 0-2 2v3" }),
    h("path", { d: "M21 8V5a2 2 0 0 0-2-2h-3" }),
    h("path", { d: "M3 16v3a2 2 0 0 0 2 2h3" }),
    h("path", { d: "M16 21h3a2 2 0 0 0 2-2v-3" }),
  );

const ICON_EXIT_FULLSCREEN = (): Element =>
  ICON(
    h("path", { d: "M8 3v3a2 2 0 0 1-2 2H3" }),
    h("path", { d: "M21 8h-3a2 2 0 0 1-2-2V3" }),
    h("path", { d: "M3 16h3a2 2 0 0 1 2 2v3" }),
    h("path", { d: "M16 21v-3a2 2 0 0 1 2-2h3" }),
  );

const iconButton = (
  tooltip: string | (() => string),
  icon: Element | (() => Element),
  onclick: () => void,
  options: { active?: () => boolean } = {},
): Element =>
  Tooltip({
    children: tooltip,
    trigger: Button(
      {
        variant: options.active
          ? () => (options.active!() ? "secondary" : "ghost")
          : "ghost",
        size: "icon",
        "aria-label": tooltip,
        onclick,
        ...(options.active
          ? { "aria-pressed": () => (options.active!() ? "true" : "false") }
          : {}),
      },
      icon,
    ),
  });

export interface PlaygroundExample {
  id: string;
  label: string;
  code: string;
}

export interface PlaygroundProps {
  /** Examples available in the picker; the first is selected initially. */
  examples: PlaygroundExample[];
}

/**
 * Playground — editable JS snippet with live preview, example picker,
 * auto-run toggle and fullscreen. Embeddable in any page.
 */
export function Playground(props: PlaygroundProps): Element {
  const { examples } = props;
  const first = examples[0]!;
  const selected = signal(first.id);
  const codeText = signal(first.code);
  const status = signal<string>("");
  const error = signal<string>("");
  const autoRun = signal(true);
  const fullscreen = signal(false);

  let disposePreview: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previewEl!: HTMLElement;

  const run = (): void => {
    clearTimeout(timer);
    error("");
    try {
      if (disposePreview) {
        disposePreview();
        disposePreview = null;
      }
      previewEl.innerHTML = "";
      const source = codeText();
      const fn = new Function(...SCOPE_KEYS, `"use strict";\n${source}`);
      disposePreview = mount(() => normalizeResult(fn(...SCOPE_VALUES)), previewEl);
      status("Updated");
    } catch (err) {
      previewEl.innerHTML = "";
      error(err instanceof Error ? err.message : String(err));
      status("Error");
    }
  };

  const schedule = (): void => {
    clearTimeout(timer);
    if (!autoRun()) return;
    timer = setTimeout(run, 300);
  };

  const pick = (id: string): void => {
    const ex = examples.find((e) => e.id === id) ?? first;
    selected(ex.id);
    codeText(ex.code);
  };

  const syncEditor = (value: string): void => {
    if (editor.value !== value) editor.value = value;
    syncHighlight();
  };

  const pickAndSync = (id: string): void => {
    pick(id);
    syncEditor(codeText());
    run();
  };

  const resetAndSync = (): void => {
    pickAndSync(selected());
  };

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(codeText());
      status("Copied");
      setTimeout(() => {
        if (status() === "Copied") status("");
      }, 1200);
    } catch {
      status("Copy failed");
    }
  };

  const format = (): void => {
    const formatted = formatJs(codeText());
    codeText(formatted);
    syncEditor(formatted);
    if (autoRun()) run();
    status("Formatted");
  };

  const editor = h("textarea", {
    class: "live-playground-editor",
    spellcheck: "false",
    onscroll: (e: Event) => {
      const el = e.target as HTMLTextAreaElement;
      hlPre.scrollTop = el.scrollTop;
      hlPre.scrollLeft = el.scrollLeft;
    },
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        run();
        return;
      }
      if (e.key !== "Tab") return;
      e.preventDefault();
      const el = e.target as HTMLTextAreaElement;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const val = el.value;
      el.value = val.slice(0, start) + "  " + val.slice(end);
      el.selectionStart = el.selectionEnd = start + 2;
      codeText(el.value);
      syncHighlight();
      status("Editing...");
      schedule();
    },
    oninput: (e: Event) => {
      codeText((e.target as HTMLTextAreaElement).value);
      syncHighlight();
      status("Editing...");
      schedule();
    },
  }) as HTMLTextAreaElement;
  editor.value = codeText();

  const hlCode = h("code", {}) as HTMLElement;
  const hlPre = h("pre", { class: "live-playground-highlight", "aria-hidden": "true" }, hlCode) as HTMLElement;
  const syncHighlight = (): void => {
    hlCode.innerHTML = highlightJs(editor.value);
  };
  syncHighlight();

  const editorWrap = h("div", { class: "live-playground-editor-wrap" }, [hlPre, editor]);

  previewEl = h("div", { class: "live-playground-preview" }) as HTMLElement;

  const examplePicker = Combobox({
    items: examples.map((ex) => ({ value: ex.id, label: ex.label })),
    value: selected,
    onValueChange: (v: string) => pickAndSync(v),
    placeholder: "Select example...",
    searchPlaceholder: "Search examples...",
    class: "live-playground-example-picker",
  });

  const root = h("div", {
    class: () => `live-playground${fullscreen() ? " is-fullscreen" : ""}`,
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === "Escape" && fullscreen()) fullscreen(false);
    },
  }, [
    h("div", { class: "live-playground-toolbar flex flex-wrap items-center gap-2" }, [
      h("label", { class: "playground-label" }, "Example"),
      examplePicker,
      h("div", { class: "live-playground-toolbar-end" }, [
        h("span", { class: "demo-label" }, () => status()),
        iconButton(
          () => (fullscreen() ? "Exit fullscreen" : "Fullscreen"),
          () => (fullscreen() ? ICON_EXIT_FULLSCREEN() : ICON_FULLSCREEN()),
          () => fullscreen(!fullscreen()),
        ),
      ]),
    ]),
    h("div", { class: "live-playground-main grid" }, [
      h("div", { class: "live-playground-pane" }, [
        h("div", { class: "live-playground-pane-head" }, [
          h("span", { class: "demo-label" }, "Code (JS)"),
          h("div", { class: "live-playground-actions" }, [
            iconButton("Copy code", ICON_COPY(), () => { void copy(); }),
            iconButton("Format code", ICON_FORMAT(), format),
            iconButton("Run (Ctrl+Enter)", ICON_RUN(), run),
            iconButton(
              () => (autoRun() ? "Auto-run: on" : "Auto-run: off"),
              ICON_AUTO_RUN(),
              () => autoRun(!autoRun()),
              { active: autoRun },
            ),
            iconButton("Reset example", ICON_RESET(), resetAndSync),
          ]),
        ]),
        editorWrap,
      ]),
      h("div", { class: "live-playground-pane" }, [
        h("div", { class: "live-playground-pane-head" }, [
          h("span", { class: "demo-label" }, "Preview"),
        ]),
        previewEl,
        () => (error() ? h("pre", { class: "live-playground-error" }, () => error()) : null),
      ]),
    ]),
    h(
      "p",
      { class: "live-playground-hint" },
      "Available in scope: SigPro (signal, computed, effect, h, For, Show...) and all sigproui components (Button, Card, Input, toast...). Return a node/array.",
    ),
  ]) as Element;

  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    clearTimeout(timer);
    disposePreview?.();
    disposePreview = null;
  });

  queueMicrotask(run);

  return root;
}
