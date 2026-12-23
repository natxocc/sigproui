import type { ComponentPage } from "./page.ts";

export const langPage: ComponentPage = {
  id: "lang",
  title: "Language (i18n)",
  description:
    "Reactive i18n built into sigproui. Register dictionaries with addLang, read/change locale with locale, and translate with t(). Dictionaries merge per locale: app keys are flat, library keys carry the sp.* prefix — no collisions. Built-in locales: en (default), es, ca.",
  demos: [
    {
      id: "basic",
      label: "Basic usage",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { addLang, Button, locale, t } from "sigproui";

addLang({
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { addLang, Button, locale, t } from "sigproui";

// addLang() merges dictionaries per locale and can be called multiple times.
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
    { name: "Key convention", type: "sp.* vs flat", description:
        "Built-in library keys are prefixed with sp. (e.g., t(\"sp.close\"), t(\"sp.search\")). App keys live flat in the same dictionaries and cannot collide with them by accident. To override a library string, register \"sp.<key>\" via addLang." },
  ],
};
