import { h, mount, signal } from "sigpro";
import * as sigpro from "sigpro";
import * as ui from "../src/index.ts";
import { Button, Combobox } from "../src/index.ts";

type Example = { id: string; label: string; code: string };

const EXAMPLES: Example[] = [
  {
    id: "counter",
    label: "Counter",
    code: `const count = signal(0);

return div({ class: "flex items-center gap-3" }, [
  Button({ variant: "outline", onclick: () => count(count() - 1) }, "-"),
  Tag({ variant: "secondary", style: "min-width:2.5rem; justify-content:center;" }, () => String(count())),
  Button({ onclick: () => count(count() + 1) }, "+"),
]);`,
  },
  {
    id: "computed",
    label: "Computed",
    code: `const price = signal(10);
const qty = signal(2);
const total = computed(() => price() * qty());

return div({ class: "flex flex-col gap-3", style: "max-width:20rem;" }, [
  div({ class: "flex items-center gap-2" }, [
    span({}, "Price"),
    Input({ type: "number", value: () => String(price()), oninput: (e) => price(Number(e.target.value)) }),
  ]),
  div({ class: "flex items-center gap-2" }, [
    span({}, "Qty"),
    Input({ type: "number", value: () => String(qty()), oninput: (e) => qty(Number(e.target.value)) }),
  ]),
  p({ style: "font-weight:600" }, () => \`Total: $\${total()}\`),
]);`,
  },
  {
    id: "input",
    label: "Input + signal",
    code: `const name = signal("");

return div({ class: "flex flex-col gap-3", style: "max-width:22rem; width:100%;" }, [
  Input({
    placeholder: "Type your name...",
    value: name,
    oninput: (e) => name(e.target.value),
  }),
  p({ class: "demo-desc" }, () => name() ? \`Hello, \${name()}!\` : "Hello..."),
]);`,
  },
  {
    id: "toggle",
    label: "Toggle / Switch",
    code: `const enabled = signal(false);

return div({ class: "flex flex-col gap-3" }, [
  div({ class: "flex items-center gap-3" }, [
    Switch({ checked: enabled, onCheckedChange: (v) => enabled(v) }),
    span({}, () => (enabled() ? "Enabled" : "Disabled")),
  ]),
  p({ class: "demo-desc" }, () => enabled() ? "Feature is ON" : "Feature is OFF"),
]);`,
  },
  {
    id: "checkbox",
    label: "Checkbox",
    code: `const done = signal(false);

return label({ class: "flex items-center gap-2", style: "cursor:pointer;" }, [
  Checkbox({ checked: done, onCheckedChange: (v) => done(v) }),
  span({}, () => (done() ? "Done!" : "Mark as done")),
]);`,
  },
  {
    id: "radio",
    label: "Radio group",
    code: `const plan = signal("pro");

return div({ class: "flex flex-col gap-3" }, [
  RadioGroup({
    value: plan,
    onValueChange: (v) => plan(v),
    items: [
      { value: "free", label: "Free" },
      { value: "pro", label: "Pro" },
      { value: "team", label: "Team" },
    ],
  }),
  p({ class: "demo-desc" }, () => \`Selected: \${plan()}\`),
]);`,
  },
  {
    id: "select",
    label: "Select",
    code: `const fruit = signal(null);

return div({ class: "flex flex-col gap-3", style: "max-width:16rem;" }, [
  Select({
    value: fruit,
    onValueChange: (v) => fruit(v),
    placeholder: "Pick a fruit",
    items: [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
      { value: "orange", label: "Orange" },
    ],
  }),
  p({ class: "demo-desc" }, () => fruit() ? \`Fruit: \${fruit()}\` : "No fruit selected"),
]);`,
  },
  {
    id: "toast",
    label: "Toast",
    code: `return div({ class: "flex flex-wrap gap-2" }, [
  Button({ onclick: () => toast("Saved") }, "Show toast"),
  Button({
    variant: "outline",
    onclick: () => toast({ title: "Done", description: "Your changes were saved.", variant: "success" }),
  }, "Success"),
  Button({
    variant: "secondary",
    onclick: () => toast({ title: "Warning", description: "Something needs attention.", variant: "warning" }),
  }, "Warning"),
  Button({
    variant: "ghost",
    onclick: () => toast({ title: "Error", description: "Something went wrong.", variant: "error" }),
  }, "Error"),
]);`,
  },
  {
    id: "dialog",
    label: "Dialog",
    code: `const open = signal(false);

return div({}, [
  Button({ onclick: () => open(true) }, "Open dialog"),
  Dialog({
    open,
    onOpenChange: (v) => open(v),
    title: "Live playground",
    description: "This dialog is rendered from editable code.",
    footer: [
      Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
      Button({ onclick: () => { open(false); toast("Confirmed"); } }, "Confirm"),
    ],
    children: p({}, "Edit the code and see changes instantly."),
  }),
]);`,
  },
  {
    id: "tabs",
    label: "Tabs",
    code: `return Tabs({
  defaultValue: "account",
  items: [
    { value: "account", label: "Account", content: p({}, "Manage your account settings.") },
    { value: "password", label: "Password", content: p({}, "Change your password here.") },
    { value: "team", label: "Team", content: p({}, "Invite and manage team members.") },
  ],
});`,
  },
  {
    id: "accordion",
    label: "Accordion",
    code: `return Accordion({
  items: [
    { value: "a", title: "What is SigPro?", content: p({}, "A tiny reactive UI runtime. No virtual DOM.") },
    { value: "b", title: "What is sigproui?", content: p({}, "A component library built on top of SigPro.") },
    { value: "c", title: "Do I need a compiler?", content: p({}, "No. Write JS and run it.") },
  ],
});`,
  },
  {
    id: "card",
    label: "Card",
    code: `return Card({
  style: "max-width:24rem;",
  title: "sigproui",
  description: "Pure JS UI components for SigPro.",
  footer: [
    Button({ variant: "outline" }, "Docs"),
    Button({}, "Get started"),
  ],
}, [
  p({}, "Fast, lightweight, and easy to customize."),
]);`,
  },
  {
    id: "tag",
    label: "Tags",
    code: `return div({ class: "flex flex-wrap gap-2" }, [
  Tag({}, "Default"),
  Tag({ variant: "secondary" }, "Secondary"),
  Tag({ variant: "outline" }, "Outline"),
  Tag({ variant: "success" }, "Success"),
  Tag({ variant: "warning" }, "Warning"),
  Tag({ variant: "error" }, "Error"),
  Tag({ variant: "info" }, "Info"),
]);`,
  },
  {
    id: "badge",
    label: "Badge",
    code: `const count = signal(3);

return div({ class: "flex items-center gap-6" }, [
  Badge({ value: count }, Button({ variant: "outline", size: "icon" }, "🔔")),
  Badge({ dot: true, variant: "success" }, Button({ variant: "outline" }, "Status")),
  Button({ variant: "ghost", onclick: () => count(count() + 1) }, "+1"),
]);`,
  },
  {
    id: "alert",
    label: "Alert",
    code: `return div({ class: "flex flex-col gap-3", style: "max-width:32rem;" }, [
  Alert({ variant: "info", title: "Heads up", description: "You can edit this code live." }),
  Alert({ variant: "success", title: "Saved", description: "Changes were applied." }),
  Alert({ variant: "error", title: "Error", description: "Something went wrong." }),
]);`,
  },
  {
    id: "avatar",
    label: "Avatar",
    code: `return div({ class: "flex items-center gap-3" }, [
  Avatar({ src: "https://i.pravatar.cc/80?img=12", alt: "User" }),
  Avatar({ src: "https://i.pravatar.cc/80?img=32", alt: "User" }),
  Avatar({ fallback: "NC" }),
]);`,
  },
  {
    id: "progress",
    label: "Progress",
    code: `const value = signal(35);

return div({ class: "flex flex-col gap-3", style: "max-width:24rem; width:100%;" }, [
  Progress({ value }),
  div({ class: "flex gap-2" }, [
    Button({ variant: "outline", onclick: () => value(Math.max(0, value() - 10)) }, "-10"),
    Button({ onclick: () => value(Math.min(100, value() + 10)) }, "+10"),
  ]),
  p({ class: "demo-desc" }, () => \`Value: \${value()}%\`),
]);`,
  },
  {
    id: "slider",
    label: "Slider",
    code: `const value = signal(50);

return div({ class: "flex flex-col gap-3", style: "max-width:24rem; width:100%;" }, [
  Slider({ value, onValueChange: (v) => value(v) }),
  p({ class: "demo-desc" }, () => \`Value: \${value()}\`),
]);`,
  },
  {
    id: "table",
    label: "Table",
    code: `return Table({
  columns: [
    { key: "name", header: "Name" },
    { key: "role", header: "Role" },
    { key: "status", header: "Status", cell: (row) => Tag({ variant: row.status === "Active" ? "success" : "secondary" }, row.status) },
  ],
  rows: [
    { name: "Ada", role: "Admin", status: "Active" },
    { name: "Linus", role: "User", status: "Pending" },
    { name: "Grace", role: "Editor", status: "Active" },
  ],
});`,
  },
  {
    id: "list",
    label: "Reactive list",
    code: `const items = signal(["SigPro", "sigproui"]);
const draft = signal("");

const add = () => {
  const v = draft().trim();
  if (!v) return;
  items([...items(), v]);
  draft("");
};

return Card({
  style: "max-width:28rem; width:100%;",
  title: "Reactive list",
  description: "Signals update only what changes.",
}, [
  div({ class: "flex flex-col gap-3" }, [
    div({ class: "flex gap-2" }, [
      Input({
        placeholder: "Add item...",
        value: draft,
        oninput: (e) => draft(e.target.value),
        onkeydown: (e) => { if (e.key === "Enter") add(); },
      }),
      Button({ onclick: add }, "Add"),
    ]),
    div({ class: "flex flex-wrap gap-2" },
      () => items().map((item, i) =>
        Tag({
          variant: "secondary",
          style: "cursor:pointer;",
          onclick: () => items(items().filter((_, idx) => idx !== i)),
        }, item + " ×")
      )
    ),
    p({ class: "demo-desc" }, () => \`\${items().length} item(s)\`),
  ]),
]);`,
  },
  {
    id: "dropdown",
    label: "Dropdown menu",
    code: `return DropdownMenu({
  trigger: Button({ variant: "outline" }, "Open menu"),
  items: [
    { label: "Edit", onSelect: () => toast("Edit") },
    { label: "Duplicate", onSelect: () => toast("Duplicate") },
    "-",
    { label: "Delete", onSelect: () => toast({ title: "Deleted", variant: "error" }) },
  ],
});`,
  },
  {
    id: "tooltip",
    label: "Tooltip",
    code: `return div({ class: "flex gap-3" }, [
  Tooltip({ children: "Hello!", trigger: Button({ variant: "outline" }, "Hover me") }),
  Tooltip({ children: "Another tip", trigger: Button({}, "Or me") }),
]);`,
  },
];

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
      const lead = trimmed.match(/^[\}\]\)]+/)?.[0] ?? "";
      for (const ch of lead) {
        if ((ch === "}" || ch === "]" || ch === ")") && indent - dedent > 0) dedent++;
      }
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
      if (ch === "{" || ch === "[" || ch === "(") indent++;
      if (ch === "}" || ch === "]" || ch === ")") indent = Math.max(0, indent - 1);
    }
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

function highlightJs(src: string): string {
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

export function livePlaygroundSection(): Element {
  const selected = signal(EXAMPLES[0]!.id);
  const codeText = signal(EXAMPLES[0]!.code);
  const status = signal<string>("");
  const error = signal<string>("");
  const autoRun = signal(true);
  const fullscreen = signal(false);

  let disposePreview: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previewEl!: HTMLElement;

  const run = (): void => {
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
    const ex = EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    selected(id);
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
        if (status() === "Copied") status("Updated");
      }, 1200);
    } catch {
      status("Copy failed");
    }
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
    items: EXAMPLES.map((ex) => ({ value: ex.id, label: ex.label })),
    value: selected,
    onValueChange: (v: string) => pickAndSync(v),
    placeholder: "Select example...",
    searchPlaceholder: "Search examples...",
    class: "live-playground-example-picker",
  });

  const root = h("section", { id: "playground", class: "demo" }, [
    h("header", { class: "demo-head" }, [
      h("h2", {}, "Playground"),
      h(
        "p",
        { class: "demo-desc" },
        "Write SigPro + sigproui JS and see the result live. No imports, no build step.",
      ),
    ]),
    h("div", {
      class: () => `live-playground${fullscreen() ? " is-fullscreen" : ""}`,
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "Escape" && fullscreen()) fullscreen(false);
      },
    }, [
      h("div", { class: "live-playground-toolbar flex flex-wrap items-center gap-2" }, [
        h("label", { class: "playground-label" }, "Example"),
        examplePicker,
        h("div", { style: "margin-left:auto; display:flex; gap:.5rem; align-items:center; flex-wrap:wrap;" }, [
          h("span", { class: "demo-label" }, () => status()),
          Button({ variant: "outline", size: "sm", onclick: () => run() }, "Run"),
          Button({ variant: "outline", size: "sm", onclick: resetAndSync }, "Reset"),
          Button({ variant: "outline", size: "sm", onclick: () => { void copy(); } }, "Copy"),
          Button({ variant: "outline", size: "sm", onclick: () => fullscreen(!fullscreen()) }, () => (fullscreen() ? "Exit fullscreen" : "Fullscreen")),
        ]),
      ]),
      h("div", { class: "live-playground-main grid" }, [
        h("div", { class: "live-playground-pane" }, [
          h("div", { class: "live-playground-pane-head" }, [
            h("span", { class: "demo-label" }, "Code (JS)"),
            h("div", { style: "display:flex; align-items:center; gap:.75rem;" }, [
              Button({ variant: "ghost", size: "sm", onclick: () => {
                const formatted = formatJs(codeText());
                codeText(formatted);
                syncEditor(formatted);
                status("Formatted");
                schedule();
              } }, "Format"),
              h("label", { class: "live-playground-toggle" }, [
                h("input", {
                  type: "checkbox",
                  checked: () => autoRun(),
                  onchange: (e: Event) => autoRun((e.target as HTMLInputElement).checked),
                }),
                " Auto-run",
              ]),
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
        { class: "demo-desc", style: "margin-top:.75rem;" },
        "Available in scope: SigPro (signal, computed, effect, h, For, Show...) and all sigproui components (Button, Card, Input, toast...). Return a node/array.",
      ),
    ]),
  ]);

  queueMicrotask(run);

  return root as Element;
}
