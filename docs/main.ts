import { effect, exposeTags, h, mount, signal } from "sigpro";
import { Button, Toaster } from "../src/index.ts";
import { pages } from "./components/index.ts";
import { layoutPage } from "./layout-page.ts";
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

/* -------------------------------------------------------------- helpers -- */

const codeBlock = (src: string): Element =>
  h("pre", { class: "demo-code" }, h("code", {}, src.trim()));

/* --------------------------------------------------------------- layout -- */

const hero = section({ class: "hero" }, [
  h1("Componentes shadcn, nativos para SigPro"),
  p(
    "Reactivos, auto-estilizados y sin Tailwind. Importa los CSS una vez y usa los componentes: el tema se controla con variables (--primary, --radius…) compatibles con shadcn.",
  ),
  codeBlock(`import "sigproui/theme.css";
import "sigproui/components.css";
import "sigproui/layout.css";
import { Button } from "sigproui";

Button({ variant: "default", onclick: () => toast("¡Hola!") }, "Click me")`),
]);

const app = (): Element => {
  const componentEntries = [...pages]
    .sort((a, b) =>
      a.title.localeCompare(b.title, "es", { sensitivity: "base" }),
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
  const navList = (list: typeof componentEntries): Element =>
    ul({}, list.map((entry) => li({}, a({ href: `#${entry.id}` }, entry.title))));
  return div({ class: "docs" }, [
    header({ class: "docs-header sp-flex sp-items-center sp-justify-between" }, [
      a({ class: "docs-title", href: "#" }, [
        h("strong", {}, "sigproui"),
        span("· shadcn para SigPro"),
      ]),
      Button(
        {
          variant: "outline",
          size: "sm",
          onclick: () => theme(theme() === "dark" ? "light" : "dark"),
        },
        () => (theme() === "dark" ? "☀ Tema claro" : "☾ Tema oscuro"),
      ),
    ]),
    div({ class: "docs-body sp-grid sp-gap-8" }, [
      aside({ class: "docs-nav" }, [
        p({ class: "docs-nav-title" }, "CSS"),
        navList(cssEntries),
        p({ class: "docs-nav-title sp-mt-5" }, "Componentes"),
        navList(componentEntries),
      ]),
      main(
        { class: "docs-main" },
        [
          hero,
          ...cssEntries.map((entry) => entry.element),
          ...componentEntries.map((entry) => entry.element),
        ],
      ),
    ]),
    Toaster(),
  ]);
};

mount(app, "#app");
