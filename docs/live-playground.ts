import { h, mount, signal } from "sigpro";
import * as sigpro from "sigpro";
import * as ui from "../src/index.ts";
import { Button, Combobox, Resizable, Tooltip } from "../src/index.ts";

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

const ICON_EDIT = (): Element =>
  ICON(
    h("path", { d: "M12 20h9" }),
    h("path", { d: "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" }),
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
  Tooltip(
    {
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
    },
    tooltip,
  );

/** Shared live-preview runner used by both playground variants. */
export interface PreviewRunner {
  /** Evaluates `source` in the shared scope, replacing the mounted result. Returns an error message or null. */
  run(source: string): string | null;
  dispose(): void;
}

export function createPreviewRunner(container: HTMLElement): PreviewRunner {
  let disposePreview: (() => void) | null = null;
  const dispose = (): void => {
    if (disposePreview) {
      disposePreview();
      disposePreview = null;
    }
  };
  return {
    run(source: string): string | null {
      try {
        dispose();
        container.innerHTML = "";
        const fn = new Function(...SCOPE_KEYS, `"use strict";\n${source}`);
        disposePreview = mount(() => normalizeResult(fn(...SCOPE_VALUES)), container);
        return null;
      } catch (err) {
        container.innerHTML = "";
        return err instanceof Error ? err.message : String(err);
      }
    },
    dispose,
  };
}

export interface PlaygroundExample {
  id: string;
  label: string;
  code: string;
}

export interface PlaygroundProps {
  /** Examples available in the picker; the first is selected initially. */
  examples: PlaygroundExample[];
  /** Optional action shown at the start of the toolbar (e.g. back to a typed demo). */
  onBack?: () => void;
}

/**
 * Playground — editable JS snippet with live preview, example picker,
 * auto-run toggle and fullscreen. Embeddable in any page.
 */
export function Playground(props: PlaygroundProps): Element {
  const { examples, onBack } = props;
  const first = examples[0]!;
  const selected = signal(first.id);
  const codeText = signal(first.code);
  const status = signal<string>("");
  const error = signal<string>("");
  const autoRun = signal(true);
  const fullscreen = signal(false);
  const narrow = window.matchMedia("(max-width: 979px)").matches;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const previewEl = h("div", { class: "live-playground-preview" }) as HTMLElement;
  const preview = createPreviewRunner(previewEl);

  const run = (): void => {
    clearTimeout(timer);
    error("");
    const message = preview.run(codeText());
    if (message) {
      error(message);
      status("Error");
    } else {
      status("Updated");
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
      ...(onBack
        ? [Button({ variant: "ghost", size: "sm", onclick: onBack }, "← Live demo")]
        : []),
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
    Resizable({
      orientation: narrow ? "vertical" : "horizontal",
      defaultSize: 50,
      min: 25,
      max: 75,
      class: "live-playground-main",
      first: h("div", { class: "live-playground-pane" }, [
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
      second: h("div", { class: "live-playground-pane" }, [
        h("div", { class: "live-playground-pane-head" }, [
          h("span", { class: "demo-label" }, "Preview"),
        ]),
        previewEl,
        () => (error() ? h("pre", { class: "live-playground-error" }, () => error()) : null),
      ]),
    }),
    h(
      "p",
      { class: "live-playground-hint" },
      "Available in scope: SigPro (signal, computed, effect, h, For, Show...) and all sigproui components (Button, Card, Input, toast...). Return a node/array.",
    ),
  ]) as Element;

  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    clearTimeout(timer);
    preview.dispose();
  });

  queueMicrotask(run);

  return root;
}

/* ------------------------------------------------------- Typing playground -- */

export interface TypingChunk {
  /** Code appended to the snippet, revealed character by character. */
  code: string;
  /**
   * Complete epilogue executed once this chunk finishes, while later chunks
   * are still hidden. Omit on the final chunk (its `code` is complete).
   */
  preview?: string;
  /** Extra pause after this chunk, in ms (default 400). */
  pause?: number;
}

export interface TypingDemo {
  id: string;
  label: string;
  chunks: TypingChunk[];
}

export interface TypingPlaygroundProps {
  demos: TypingDemo[];
  /** Called with the full snippet when the user chooses to edit it. */
  onEdit?: (code: string) => void;
}

const TYPING_MIN_CPS = 110;
const TYPING_TARGET_SECONDS = 13;

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * TypingPlayground — reveals a snippet as if typed, running each completed
 * chunk in the live preview. Plays once when scrolled into view, with Replay
 * and an optional Edit action.
 */
export function TypingPlayground(props: TypingPlaygroundProps): Element {
  const { demos, onEdit } = props;
  const firstDemo = demos[0]!;
  const selected = signal(firstDemo.id);

  interface Script {
    chunks: TypingChunk[];
    fullCode: string;
    ends: number[];
    charsPerSecond: number;
  }

  const makeScript = (demo: TypingDemo): Script => {
    const ends: number[] = [];
    let total = 0;
    for (const chunk of demo.chunks) {
      total += chunk.code.length;
      ends.push(total);
    }
    return {
      chunks: demo.chunks,
      fullCode: demo.chunks.map((chunk) => chunk.code).join(""),
      ends,
      charsPerSecond: Math.max(TYPING_MIN_CPS, total / TYPING_TARGET_SECONDS),
    };
  };

  let script = makeScript(firstDemo);

  const typing = signal(false);
  const done = signal(false);
  const error = signal("");

  const previewEl = h("div", {
    class: () =>
      `live-playground-preview typing-preview${typing() ? " is-typing" : ""}`,
  }) as HTMLElement;
  const preview = createPreviewRunner(previewEl);

  const codeEl = h("code", {}) as HTMLElement;
  const codePre = h(
    "pre",
    { class: "typing-code", tabindex: "0", "aria-label": "Example code" },
    codeEl,
  ) as HTMLElement;

  const renderCode = (text: string): void => {
    codeEl.innerHTML =
      (text ? highlightJs(text) : "") +
      '<span class="typing-caret" aria-hidden="true"></span>';
    codePre.scrollTop = codePre.scrollHeight;
  };

  let typedLength = 0;
  let carry = 0;
  let rafId = 0;
  let lastTs = 0;
  let pauseUntil = 0;
  let started = false;
  let observer: IntersectionObserver | undefined;

  const chunkAt = (length: number): number => {
    const { ends, chunks } = script;
    for (let i = 0; i < ends.length; i++) {
      if (length < ends[i]!) return i;
    }
    return chunks.length - 1;
  };

  const runCheckpoint = (index: number, sourceCode: string): void => {
    const chunk = script.chunks[index]!;
    const source = chunk.preview ? `${sourceCode}\n${chunk.preview}` : sourceCode;
    const message = preview.run(source);
    error(message ?? "");
  };

  const stopFrames = (): void => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    lastTs = 0;
  };

  const finish = (): void => {
    stopFrames();
    typedLength = script.fullCode.length;
    renderCode(script.fullCode);
    const message = preview.run(script.fullCode);
    error(message ?? "");
    typing(false);
    done(true);
  };

  const tick = (ts: number): void => {
    rafId = 0;
    if (!typing()) return;
    const dt = lastTs ? Math.min(ts - lastTs, 64) : 16;
    lastTs = ts;

    if (ts < pauseUntil) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const index = chunkAt(typedLength);
    const chunk = script.chunks[index]!;
    const end = script.ends[index]!;
    carry += (dt / 1000) * script.charsPerSecond;
    const step = Math.floor(carry);
    if (step > 0) {
      carry -= step;
      typedLength = Math.min(end, typedLength + step);
      renderCode(script.fullCode.slice(0, typedLength));
    }

    if (typedLength >= end) {
      if (typedLength >= script.fullCode.length) {
        finish();
        return;
      }
      runCheckpoint(index, script.fullCode.slice(0, typedLength));
      pauseUntil = ts + (chunk.pause ?? 400);
    }

    rafId = requestAnimationFrame(tick);
  };

  const restart = (): void => {
    stopFrames();
    started = true;
    typedLength = 0;
    carry = 0;
    pauseUntil = 0;
    error("");
    done(false);
    preview.dispose();
    previewEl.innerHTML = "";

    if (script.fullCode.length === 0 || prefersReducedMotion()) {
      finish();
      return;
    }

    typing(true);
    renderCode("");
    rafId = requestAnimationFrame(tick);
  };

  const switchDemo = (id: string): void => {
    if (id === selected()) return;
    selected(id);
    script = makeScript(demos.find((demo) => demo.id === id) ?? firstDemo);
    restart();
  };

  const resume = (): void => {
    if (done() || rafId) return;
    typing(true);
    lastTs = 0;
    rafId = requestAnimationFrame(tick);
  };

  const root = h(
    "div",
    {
      class: () =>
        `live-playground typing-playground${typing() ? " is-typing" : ""}${
          done() ? " is-done" : ""
        }`,
    },
    [
      h(
        "div",
        { class: "live-playground-toolbar flex flex-wrap items-center gap-2" },
        [
          h("span", { class: "demo-label" }, "Live build"),
          h(
            "div",
            { class: "typing-demos flex flex-wrap items-center gap-1" },
            demos.map((demo) =>
              Button(
                {
                  size: "sm",
                  variant: () =>
                    selected() === demo.id ? "secondary" : "ghost",
                  onclick: () => switchDemo(demo.id),
                },
                demo.label,
              ),
            ),
          ),
          h("div", { class: "live-playground-toolbar-end" }, [
            h("span", { class: "demo-label" }, () =>
              error()
                ? "Error"
                : typing()
                  ? "Typing…"
                  : done()
                    ? "Ready — click around"
                    : "Ready",
            ),
            h("div", { class: "typing-actions" }, [
              Button(
                { variant: "ghost", size: "sm", onclick: () => restart() },
                [ICON_RESET(), "Replay"],
              ),
              ...(onEdit
                ? [
                    Button(
                      {
                        variant: "outline",
                        size: "sm",
                        onclick: () => onEdit(script.fullCode),
                      },
                      [ICON_EDIT(), "Edit"],
                    ),
                  ]
                : []),
            ]),
          ]),
        ],
      ),
      h("div", { class: "live-playground-main grid" }, [
        h("div", { class: "live-playground-pane" }, [
          h("div", { class: "live-playground-pane-head" }, [
            h("span", { class: "demo-label" }, "Code (JS)"),
          ]),
          codePre,
        ]),
        h("div", { class: "live-playground-pane" }, [
          h("div", { class: "live-playground-pane-head" }, [
            h("span", { class: "demo-label" }, "Preview"),
          ]),
          previewEl,
          () =>
            error()
              ? h("pre", { class: "live-playground-error" }, () => error())
              : null,
        ]),
      ]),
      h(
        "p",
        { class: "live-playground-hint" },
        "This snippet is typed and mounted live in your browser, one section at a time. Replay it, or hit Edit to change the code and see it respond.",
      ),
    ],
  ) as Element;

  if (typeof IntersectionObserver !== "undefined" && !prefersReducedMotion()) {
    observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          if (!started) restart();
          else if (!done()) resume();
        } else if (!done()) {
          stopFrames();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(root);
  } else {
    restart();
  }

  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    stopFrames();
    observer?.disconnect();
    preview.dispose();
  });

  return root;
}
