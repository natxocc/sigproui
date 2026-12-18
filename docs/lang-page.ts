import type { ComponentPage } from "./page.ts";

export const langPage: ComponentPage = {
  id: "lang",
  title: "Language (i18n)",
  description:
    "Reactive i18n built into sigproui. Register dictionaries with addLang, read/change locale with locale, and translate with t(). Dictionaries merge, so app and library keys can live together. Built-in locales: en (default), es, ca.",
  demos: [
    {
      id: "basic",
      label: "Basic usage",
      code: `addLang({
  en: { greeting: "Hello", save: "Save", welcome: "Welcome, {name}" },
  es: { greeting: "Hola", save: "Guardar", welcome: "Bienvenido, {name}" },
});

return div({ class: "flex flex-col gap-3" }, [
  div({ class: "flex items-center gap-2" }, [
    span({ class: "demo-desc" }, () => "locale = " + locale()),
  ]),
  div({ class: "flex items-center gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => locale("en") }, "EN"),
    Button({ variant: "outline", size: "sm", onclick: () => locale("es") }, "ES"),
  ]),
  p({ class: "text-lg font-medium" }, t("greeting")),
  p(t("welcome", { name: "Natxo" })),
  Button({ size: "sm" }, t("save")),
]);`,
    },
    {
      id: "merge",
      label: "Merge translations",
      code: `// addLang() merges dictionaries per locale and can be called multiple times.
addLang({
  en: { welcome: "Welcome, {name}" },
  es: { welcome: "Bienvenido, {name}" },
});
addLang({
  fr: { welcome: "Bienvenue, {name}" },
});

return div({ class: "flex flex-col gap-3 items-start" }, [
  div({ class: "flex items-center gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => locale("en") }, "EN"),
    Button({ variant: "outline", size: "sm", onclick: () => locale("es") }, "ES"),
    Button({ variant: "outline", size: "sm", onclick: () => locale("fr") }, "FR"),
  ]),
  p(t("welcome", { name: "Natxo" })),
  p({ class: "demo-desc" }, () => "locale = " + locale()),
]);`,
    },
  ],
  props: [
    { name: "locale()", type: "() => string", description: "Reads the active locale (reactive signal)." },
    { name: 'locale("es")', type: "(value: string) => void", description: "Sets the active locale." },
    { name: "addLang(obj)", type: "(obj: Record<string, Record<string, string>>) => void", description: "Registers/merges translation dictionaries per locale. Multiple calls and JSON imports are merged." },
    { name: 't("key", vars?)', type: "(key: string, vars?: Record<string, string | number>) => () => string", description:
        "Returns a reactive getter for the key. Supports {name} interpolation. Fallback: current locale → en → key." },
    { name: "Key convention", type: "simple words", description:
        "sigproui uses simple reserved keys (close, next, search...). App keys can be added in the same dictionaries; use your own prefix if you want to avoid collisions." },
  ],
};
