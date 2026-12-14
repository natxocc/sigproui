import { effect, h, mount, signal } from "sigpro";
import { exposeTags } from "sigpro/tags";
import { Button, CommandDialog, Toaster } from "../src/index.ts";
import { pages } from "./components/index.ts";
import { layoutPage } from "./layout-page.ts";
import { langPage } from "./lang-page.ts";
import { helpersPage } from "./helpers-page.ts";
import { toastPosition } from "./components/toast.ts";
import { renderComponentPage } from "./page.ts";

exposeTags();

const { div, span, p, header, aside, main, section, h1, ul, li, a } = window;

/* ---------------------------------------------------------------- theme -- */

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const theme = signal<string>(
  localStorage.getItem("docs-theme") ?? (prefersDark ? "dark" : "light"),
);

effect(() => {
  document.documentElement.classList.toggle("dark", theme() === "dark");
  localStorage.setItem("docs-theme", theme());
});

/* --------------------------------------------------------------- routing -- */
/* One section at a time: the hash selects the view ("" = home/hero).       */

const route = signal<string>(window.location.hash.slice(1));
window.addEventListener("hashchange", () => {
  route(window.location.hash.slice(1));
  requestAnimationFrame(() => window.scrollTo(0, 0));
});

/** Controls the command palette (search the nav entries). */
const searchOpen = signal(false);

/* -------------------------------------------------------------- helpers -- */

const codeBlock = (src: string): Element =>
  h("pre", { class: "demo-code" }, h("code", {}, src.trim()));

/* --------------------------------------------------------------- layout -- */

const hero = section({ class: "hero" }, [
  h1("UI components, native to SigPro"),
  p(
    "Reactive, self-styled, and without Tailwind. Import the CSS once and use the components: the theme is controlled with variables (--primary, --radius…).",
  ),
  codeBlock(`import "sigproui/theme.css";
import "sigproui/components.css";
import "sigproui/layout.css";
import { Button } from "sigproui";

Button({ variant: "default", onclick: () => toast("Hello!") }, "Click me")`),
]);

const app = (): Element => {
  const componentEntries = [...pages]
    .sort((a, b) =>
      a.title.localeCompare(b.title, "en", { sensitivity: "base" }),
    )
    .map((page) => ({
      id: page.id,
      title: page.title,
      element: renderComponentPage(page),
    }));
  const cssEntries = [
    {
      id: layoutPage.id,
      title: layoutPage.title,
      element: renderComponentPage(layoutPage),
    },
  ];
  const langEntries = [
    {
      id: langPage.id,
      title: langPage.title,
      element: renderComponentPage(langPage),
    },
  ];
  const helperEntries = [
    {
      id: helpersPage.id,
      title: helpersPage.title,
      element: renderComponentPage(helpersPage),
    },
  ];
  const navList = (list: typeof componentEntries): Element =>
    ul(
      {},
      list.map((entry) =>
        li(
          {},
          a(
            {
              href: `#${entry.id}`,
              class: () => (route() === entry.id ? "is-active" : ""),
            },
            entry.title,
          ),
        ),
      ),
    );
  const view = (entry: (typeof componentEntries)[number]): Element =>
    div({ class: () => (route() === entry.id ? "" : "hidden") }, entry.element);
  const searchItems = [
    ...cssEntries,
    ...langEntries,
    ...helperEntries,
    ...componentEntries,
  ].map((entry) => ({
    value: `#${entry.id}`,
    label: entry.title,
  }));
  return div({ class: "docs" }, [
    header({ class: "docs-header flex items-center justify-between" }, [
      a({ class: "docs-title", href: "#" }, [
        h("strong", {}, "sigproui"),
        span("· UI for SigPro"),
      ]),
      Button(
        {
          variant: "outline",
          size: "sm",
          onclick: () => searchOpen(true),
        },
        "Search…",
      ),
      Button(
        {
          variant: "outline",
          size: "sm",
          onclick: () => theme(theme() === "dark" ? "light" : "dark"),
        },
        () => (theme() === "dark" ? "☀ Light theme" : "☾ Dark theme"),
      ),
    ]),
    div({ class: "docs-body grid gap-8" }, [
      aside({ class: "docs-nav" }, [
        p({ class: "docs-nav-title" }, "CSS"),
        navList(cssEntries),
        p({ class: "docs-nav-title" }, "Language"),
        navList(langEntries),
        p({ class: "docs-nav-title" }, "Helpers"),
        navList(helperEntries),
        p({ class: "docs-nav-title" }, "Components"),
        navList(componentEntries),
      ]),
      main(
        { class: "docs-main" },
        [
          div({ class: () => (route() ? "hidden" : "") }, hero),
          ...cssEntries.map(view),
          ...langEntries.map(view),
          ...helperEntries.map(view),
          ...componentEntries.map(view),
        ],
      ),
    ]),
    CommandDialog({
      open: searchOpen,
      onOpenChange: (v) => searchOpen(v),
      items: searchItems,
      onSelect: (v) => {
        window.location.hash = v;
      },
    }),
    Toaster({ position: toastPosition }),
  ]);
};

mount(app, "#app");
