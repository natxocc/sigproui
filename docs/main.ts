import { effect, h, mount, signal, untrack } from "sigpro";
import { exposeTags } from "sigpro/tags";
import { Button, CommandDialog, Drawer, Icon, Select, Toaster, locale } from "../src/index.ts";
import { pages } from "./components/index.ts";
import { layoutPage } from "./layout-page.ts";
import { langPage } from "./lang-page.ts";
import { datesPage } from "./dates-page.ts";
import { stylingPage } from "./styling-page.ts";
import { dndPage } from "./dnd-page.ts";
import { formatPage } from "./format-page.ts";
import { exportPage } from "./export-page.ts";
import { colorHelperPage } from "./color-helper-page.ts";
import { textPage } from "./text-page.ts";
import { reactivityPage } from "./reactivity-page.ts";
import { aiSkillsPage } from "./ai-skills-page.ts";
import { toastPosition } from "./components/toast.ts";
import { renderComponentPage } from "./page.ts";
import type { ComponentPage } from "./page.ts";
import { Playground, TypingPlayground, highlightJs } from "./live-playground.ts";
import { typingDemos } from "./typing-demo.ts";
import pkg from "../package.json";

exposeTags();

const { div, span, p, header, aside, main, section, h1, h2, h3, ul, li, a, pre, code } = window as any;

/* ---------------------------------------------------------------- theme -- */

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const theme = signal<string>(
  localStorage.getItem("docs-theme") ?? (prefersDark ? "dark" : "light"),
);

effect(() => {
  document.documentElement.classList.toggle("dark", theme() === "dark");
  localStorage.setItem("docs-theme", theme());
});

/* ------------------------------------------------------------------- lang -- */

// The docs chrome stays in English; this only drives sigproui's locale signal,
// so component-internal strings (demos and playgrounds) follow the selection.
locale(localStorage.getItem("docs-lang") ?? "en");
effect(() => {
  localStorage.setItem("docs-lang", locale());
});

/* --------------------------------------------------------------- routing -- */

const route = signal<string>(window.location.hash.slice(1));
window.addEventListener("hashchange", () => {
  route(window.location.hash.slice(1));
  requestAnimationFrame(() => window.scrollTo(0, 0));
});

const searchOpen = signal(false);

/** Mobile navigation drawer: the sidebar is hidden below 900px. */
const navOpen = signal(false);
window.matchMedia("(min-width: 900px)").addEventListener("change", (e) => {
  if (e.matches) navOpen(false);
});

/* -------------------------------------------------------------- helpers -- */

const codeBlock = (src: string): Element => {
  const el = h("code", {});
  el.innerHTML = highlightJs(src.trim());
  return h("pre", { class: "demo-code" }, el);
};

const GITHUB_URL = "https://github.com/natxocc/sigproui";

const GitHubIcon = () =>
  h("svg", { viewBox: "0 0 24 24", width: "18", height: "18", fill: "currentColor", "aria-hidden": "true" },
    h("path", { d: "M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.98 10.98 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" })
  );

/* ----------------------------------------------------------------- pages -- */

/** Home live demo: typed build by default, switchable to the editable playground. */
const liveDemo = (): Element => {
  const host = div({});
  function showTyping(): void {
    mount(
      () =>
        TypingPlayground({
          demos: typingDemos,
          onEdit: showPlayground,
        }),
      host,
    );
  }
  function showPlayground(code: string): void {
    mount(
      () =>
        Playground({
          examples: [{ id: "acme-dashboard", label: "Acme dashboard", code }],
          onBack: showTyping,
        }),
      host,
    );
  }
  showTyping();
  return host;
};

const homePage = section({ class: "demo hero-page" }, [
  div({ class: "hero" }, [
    p({ class: "demo-label", style: "margin-bottom:.75rem; letter-spacing:.08em; text-transform:uppercase;" }, "Pure JS · Powered by SigPro"),
    h1({ style: "font-size:clamp(2rem,5vw,3.5rem); line-height:1.05; max-width:52rem;" }, "UI components that feel instant."),
    p({ class: "demo-desc", style: "font-size:1.1rem; max-width:46rem; margin-top:1rem;" },
      "sigproui is a pure JavaScript component library for SigPro. No virtual DOM, no heavy runtime — just fast, lightweight, ergonomic UI you can actually enjoy building."
    ),
    p({ class: "demo-desc", style: "max-width:46rem; margin-top:.5rem;" },
      "Built on SigPro signals, every update is precise. Small bundles, direct code, real speed."
    ),
    p({ class: "demo-desc", style: "max-width:46rem; margin-top:.5rem;" },
      "Every example here is real, editable code running live in your browser — no compiler, no bundler, no virtual DOM. Svelte, Vue and Solid can't run their component code without a build step. SigPro just runs."
    ),
    div({ style: "display:flex; gap:.75rem; flex-wrap:wrap; margin-top:1.5rem;" }, [
      h("a", { href: "#get-started", style: "text-decoration:none;" },
        Button({ variant: "default" }, "Get started")
      ),
      h("a", { href: GITHUB_URL, target: "_blank", rel: "noopener noreferrer", style: "text-decoration:none;" },
        Button({ variant: "outline" }, [GitHubIcon(), "GitHub"])
      ),
      h("a", { href: "https://sigpro.natxocc.com", target: "_blank", rel: "noopener noreferrer", style: "text-decoration:none;" },
        Button({ variant: "ghost" }, "SigPro docs")
      ),
    ]),
  ]),
  div({ class: "grid gap-4", style: "margin-top:2.25rem; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));" }, [
    div({ class: "demo-example" }, [h3({ class: "demo-example-title" }, "⚡ Pure JS. Real speed."), p({ class: "demo-example-desc" }, "SigPro + sigproui are extremely fast and lightweight. No virtual DOM overhead, just precise reactive updates.")]),
    div({ class: "demo-example" }, [h3({ class: "demo-example-title" }, "🧩 Ergonomic by design"), p({ class: "demo-example-desc" }, "Simple APIs, predictable components, and code that reads clean. Build more, fight less.")]),
    div({ class: "demo-example" }, [h3({ class: "demo-example-title" }, "🎨 Styled, not locked in"), p({ class: "demo-example-desc" }, "Semantic CSS and theme variables. Customize everything without fighting a utility-class maze.")]),
    div({ class: "demo-example" }, [h3({ class: "demo-example-title" }, "▶ Live by nature"), p({ class: "demo-example-desc" }, "Real code runs in the browser with zero compile step. Edit any example on this site and watch it respond instantly — no REPL sandbox, no build pipeline.")]),
  ]),
  div({ style: "margin-top:1.5rem;" }, [
    h3({ class: "demo-example-title" }, "Live build — watch it type itself"),
    p({ class: "demo-example-desc" }, "Real sigproui code typed live and mounted in your browser, one section at a time. Replay it, then hit Edit to change the code and watch it respond instantly — no compiler in the loop, no virtual DOM, no framework runtime."),
    liveDemo(),
  ]),
]);

const getStartedPage = section({ id: "get-started", class: "demo" }, [
  header({ class: "demo-head" }, [
    h2("Get started"),
    p({ class: "demo-desc" }, "Install sigproui and start building with SigPro."),
  ]),
  div({ class: "demo-example" }, [
    h3({ class: "demo-example-title" }, "1. Install"),
    codeBlock(`npm install sigproui sigpro
# or
bun add sigproui sigpro`),
  ]),
  div({ class: "demo-example" }, [
    h3({ class: "demo-example-title" }, "2. Import styles"),
    p({ class: "demo-example-desc" }, "Import the CSS once in your app entry."),
    codeBlock(`import "sigproui/theme.css";
import "sigproui/components.css";
import "sigproui/layout.css";
// import "sigproui/apps.css";   // only if you use the Apps (Chat, Mail, Kanban…)`),
  ]),
  div({ class: "demo-example" }, [
    h3({ class: "demo-example-title" }, "3. Use components"),
    codeBlock(`import { signal } from "sigpro";
import { Button, Input, toast } from "sigproui";

const name = signal("");

Input({ value: name, onInput: (e) => name(e.target.value), placeholder: "Your name" });
Button({ onclick: () => toast(\`Hello \${name()}\`) }, "Greet");`),
  ]),
  div({ class: "demo-example" }, [
    h3({ class: "demo-example-title" }, "4. Theme"),
    p({ class: "demo-example-desc" }, "Customize with CSS variables. Override them globally in :root (and .dark for dark mode):"),
    codeBlock(`:root {
  --primary: oklch(0.55 0.2 250);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --radius: 0.5rem;
}

.dark {
  --primary: oklch(0.72 0.18 250);
  --primary-foreground: oklch(0.145 0 0);
}`),
    p({ class: "demo-example-desc", style: "margin-top:.75rem;" }, "Common tokens: --background/--foreground, --card, --popover, --primary, --secondary, --muted, --accent, --info, --success, --warning, --error (each with -foreground), --border, --input, --ring, --radius, --sp-spacing, --sp-font-sans."),
    p({ class: "demo-example-desc", style: "margin-top:.75rem;" }, "To use a custom theme, create your own CSS file and import it after the base theme:"),
    codeBlock(`/* src/theme-custom.css */
:root {
  --primary: oklch(0.6 0.2 145);
  --primary-foreground: white;
  --radius: 0.75rem;
}

.dark {
  --primary: oklch(0.72 0.18 145);
}`),
    codeBlock(`import "sigproui/theme.css";
import "./theme-custom.css";   // your overrides
import "sigproui/components.css";
import "sigproui/layout.css";
// import "sigproui/apps.css";   // only if you use the Apps`),
    p({ class: "demo-example-desc", style: "margin-top:.75rem;" }, "Scope tokens to a section with any selector (or nested selectors). You can also apply .dark on any element to force dark mode for that subtree:"),
    codeBlock(`.sidebar {
  --primary: oklch(0.6 0.2 250);
  --secondary: oklch(0.92 0.03 250);
}

.sidebar .danger-zone {
  --primary: oklch(0.62 0.22 25); /* nested: overrides only inside */
}`),
    codeBlock(`<div class="sidebar">...</div>
<div class="dark">...</div> <!-- dark tokens for this subtree -->`),
    p({ class: "demo-example-desc", style: "margin-top:.75rem;" }, "Scale the whole UI by changing the root font size (components use rem):"),
    codeBlock(`html {
  font-size: 15px; /* default is 16px */
}`),
    p({ class: "demo-example-desc", style: "margin-top:.75rem;" }, "The Theme() component is a small helper that applies token overrides inline (useful for reactive values or quick scoping):"),
    codeBlock(`import { Theme, Button, Card } from "sigproui";

Theme({ primary: "oklch(0.62 0.2 145)" },
  Card({ title: "Green section", footer: Button("Action") }, "Scoped content."));`),
    p({ class: "demo-example-desc", style: "margin-top:.75rem;" }, "Note: overlays (Dialog, Popover, menus, toasts...) are portaled to <body>, so a scoped Theme() does not affect them; they use the global tokens."),
  ]),
]);

/* --------------------------------------------------------------- layout -- */

const app = (): Element => {
  const sortedPages = [...pages].sort((a, b) =>
    a.title.localeCompare(b.title, "en", { sensitivity: "base" }),
  );
  const toEntry = (page: ComponentPage) => ({
    id: page.id,
    title: page.title,
    element: renderComponentPage(page, true),
  });
  const componentEntries = sortedPages
    .filter((page) => page.kind !== "app")
    .map(toEntry);
  const appEntries = sortedPages
    .filter((page) => page.kind === "app")
    .map(toEntry);
  // AI Skills is listed under the Home nav group (after Installation).
  const aiSkillsEntries = [
    {
      id: "ai-skills",
      title: "AI Skills",
      element: aiSkillsPage(
        appEntries.map((entry) => ({ id: entry.id, title: entry.title })),
      ),
    },
  ];
  const cssEntries = [{ id: layoutPage.id, title: layoutPage.title, element: renderComponentPage(layoutPage) }];
  const langEntries = [{ id: langPage.id, title: langPage.title, element: renderComponentPage(langPage) }];
  const helperEntries = [
    datesPage,
    stylingPage,
    dndPage,
    colorHelperPage,
    textPage,
    formatPage,
    exportPage,
    reactivityPage,
  ].map((page) => ({ id: page.id, title: page.title, element: renderComponentPage(page) }));

  const navList = (list: { id: string; title: string }[]): Element =>
    ul(list.map((entry) =>
      li(a({ href: `#${entry.id}`, class: () => (route() === entry.id ? "is-active" : ""), onclick: () => navOpen(false) }, [
        entry.title,
      ]))
    ));

  const view = (entry: { id: string; element: Element }): Element =>
    div({ class: () => (route() === entry.id ? "" : "hidden") }, entry.element);

  const mainEntries = [ ...cssEntries, ...langEntries, ...aiSkillsEntries, ...componentEntries, ...appEntries, ...helperEntries ];

  /* ---- collapsible sidebar groups --------------------------------------- */

  const NAV_OPEN_KEY = "docs-nav-open";
  const readNavOpen = (): Record<string, boolean> => {
    try {
      const raw = localStorage.getItem(NAV_OPEN_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  };
  const openGroups = signal<Record<string, boolean>>(readNavOpen());
  const setGroupOpen = (key: string, open: boolean): void => {
    const next = { ...openGroups(), [key]: open };
    openGroups(next);
    try {
      localStorage.setItem(NAV_OPEN_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: keep in-memory state */
    }
  };

  const groupDefs = [
    { key: "components", title: "Components", entries: componentEntries },
    ...(appEntries.length > 0 ? [{ key: "apps", title: "Apps", entries: appEntries }] : []),
    { key: "helpers", title: "Helpers", entries: helperEntries },
  ];

  // Open the section containing the active route, without re-opening it when
  // the user manually collapses it afterwards.
  effect(() => {
    const current = route();
    const match = groupDefs.find((group) =>
      group.entries.some((entry) => entry.id === current),
    );
    if (!match) return;
    untrack(() => {
      if (!openGroups()[match.key]) setGroupOpen(match.key, true);
    });
  });

  const navGroup = (
    title: string,
    key: string,
    entries: { id: string; title: string }[],
  ): Element =>
    div({ class: "docs-nav-group" }, [
      h(
        "button",
        {
          type: "button",
          class: "docs-nav-title docs-nav-group-toggle",
          "aria-expanded": () => (openGroups()[key] ? "true" : "false"),
          onclick: () => setGroupOpen(key, !openGroups()[key]),
        },
        [
          span(title),
          Icon({ name: "chevron-right", size: "sm", class: "docs-nav-chevron" }),
        ],
      ),
      div(
        { class: "docs-nav-group-body", hidden: () => !openGroups()[key] },
        navList(entries),
      ),
    ]);

  /** Shared navigation content — used by the desktop sidebar and the mobile drawer. */
  const navSections = (): Element[] => [
    p({ class: "docs-nav-title" }, "Home"),
    navList([
      { id: "", title: "Overview" },
      { id: "get-started", title: "Installation" },
      ...aiSkillsEntries,
      ...cssEntries,
      ...langEntries,
    ]),
    ...groupDefs.map((group) => navGroup(group.title, group.key, group.entries)),
  ];

  return div({ class: "docs" }, [
    header({ class: "docs-header flex items-center justify-between" }, [
      Button({ variant: "ghost", size: "icon", class: "docs-nav-toggle", "aria-label": "Open navigation", onclick: () => navOpen(true) }, Icon({ name: "menu", size: 18 })),
      a({ class: "docs-title", href: "#" }, [h("strong", {}, "sigproui"), span(`v${pkg.version}`), span("· UI for SigPro")]),
      div({ style: "display:flex; gap:.5rem; align-items:center; margin-left:auto;" }, [
        Button({ variant: "outline", size: "sm", onclick: () => searchOpen(true) }, "Search…"),
        h("a", { href: GITHUB_URL, target: "_blank", rel: "noopener noreferrer", style: "text-decoration:none; display:inline-flex;" },
          Button({ variant: "outline", size: "sm" }, [GitHubIcon(), "GitHub"])
        ),
        Select({
          items: [
            { value: "en", label: "EN" },
            { value: "es", label: "ES" },
            { value: "ca", label: "CA" },
          ],
          value: locale,
          onValueChange: (v) => locale(v as string),
          size: "sm",
          class: "docs-lang-select",
          "aria-label": "Language",
        }),
        Button({ variant: "outline", size: "sm", onclick: () => theme(theme() === "dark" ? "light" : "dark") }, () => (theme() === "dark" ? "☀ Light" : "☾ Dark")),
      ]),
    ]),
    div({ class: "docs-body grid gap-8" }, [
      aside({ class: "docs-nav" }, navSections()),
      main({ class: "docs-main" }, [
        div({ class: () => (route() === "" ? "" : "hidden") }, homePage),
        div({ class: () => (route() === "get-started" ? "" : "hidden") }, getStartedPage),
        ...mainEntries.map((entry) => view(entry)),
      ]),
    ]),
    CommandDialog({
      open: searchOpen,
      onOpenChange: (v) => searchOpen(v),
      items: [
        { value: "#", label: "Home" },
        { value: "#get-started", label: "Get started" },
        ...aiSkillsEntries.map(e => ({ value: `#${e.id}`, label: e.title })),
        ...cssEntries.map(e => ({ value: `#${e.id}`, label: e.title })),
        ...langEntries.map(e => ({ value: `#${e.id}`, label: e.title })),
        ...helperEntries.map(e => ({ value: `#${e.id}`, label: e.title })),
        ...componentEntries.map(e => ({ value: `#${e.id}`, label: e.title })),
        ...appEntries.map(e => ({ value: `#${e.id}`, label: e.title })),
      ],
      onSelect: (v) => { window.location.hash = v; },
    }),
    Drawer(
      {
        open: navOpen,
        onOpenChange: (v) => navOpen(v),
        side: "left",
        title: "Navigation",
        class: "docs-nav-drawer",
      },
      div({ class: "docs-nav docs-nav--drawer" }, navSections()),
    ),
    Toaster({ position: toastPosition }),
  ]);
};

mount(app, "#app");
