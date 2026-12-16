import { addLang, locale, t } from "../src/index.ts";
import { Button } from "../src/index.ts";
import { div, p, span, pre } from "./dom.ts";
import type { ComponentPage } from "./page.ts";

addLang({
  en: { greeting: "Hello", save: "Save", welcome: "Welcome, {name}" },
  es: { greeting: "Hola", save: "Guardar", welcome: "Bienvenido, {name}" },
});

const pill = (code: string, label: string) =>
  Button(
    {
      variant: "outline",
      size: "sm",
      onclick: () => locale(code),
    },
    label,
  );

export const langPage: ComponentPage = {
  id: "lang",
  title: "Language (i18n)",
  description:
    "Reactive i18n built into sigproui. Register dictionaries with addLang, read/change locale with locale, and translate with t(). Dictionaries merge, so app and library keys can live together. Built-in locales: en (default), es, ca.",
  playground: {
    options: [
      {
        id: "locale",
        label: "Locale",
        values: [
          { value: "en", label: "en" },
          { value: "es", label: "es" },
        ],
      },
    ],
    render: (v) => {
      locale(v.locale ?? "en");
      return div({ class: "flex flex-col gap-3" }, [
        p({ class: "text-lg font-medium" }, t("greeting")),
        p({}, t("welcome", { name: "Natxo" })),
        div({}, [Button({ size: "sm" }, t("save"))]),
      ]);
    },
    code: (v) =>
      `import { addLang, locale, t } from "sigproui";

addLang({
  en: { greeting: "Hello", save: "Save", welcome: "Welcome, {name}" },
  es: { greeting: "Hola",  save: "Guardar", welcome: "Bienvenido, {name}" },
});

locale(${JSON.stringify(v.locale ?? "en")});

p({}, t("greeting"));
p({}, t("welcome", { name: "Natxo" }));`,
  },
  examples: [
    {
      title: "Basic usage",
      code: `import { addLang, locale, t } from "sigproui";

addLang({
  en: { greeting: "Hello", welcome: "Welcome, {name}" },
  es: { greeting: "Hola",  welcome: "Bienvenido, {name}" },
});

locale();        // "en" (read)
locale("es");    // change locale

p({}, t("greeting"));                 // reactive
p({}, t("welcome", { name: "Natxo" })); // interpolation`,
      element: div({ class: "flex flex-col gap-3" }, [
        div({ class: "flex items-center gap-2" }, [
          span({ class: "text-sm text-muted-foreground" }, () => `locale = ${locale()}`),
        ]),
        div({ class: "flex items-center gap-2" }, [pill("en", "EN"), pill("es", "ES")]),
        p({ class: "text-lg font-medium" }, t("greeting")),
        p({}, t("welcome", { name: "Natxo" })),
        Button({ size: "sm" }, t("save")),
      ]),
    },
    {
      title: "Merge app translations (JSON / multiple calls)",
      code: `import { addLang, locale } from "sigproui";
import en from "./i18n/en.json";
import es from "./i18n/es.json";

// Library keys and app keys merge together
addLang({ en, es });
addLang({ fr: { welcome: "Bienvenue, {name}" } });

locale("fr");`,
      element: div({ class: "flex flex-col gap-2" }, [
        p({ class: "text-sm text-muted-foreground" },
          "addLang() merges dictionaries per locale. You can call it multiple times and mix JSON files."),
        pre({ class: "text-xs" }, `// en.json\n{ "welcome": "Welcome, {name}", "checkout": "Checkout" }`),
      ]),
    },
  ],
  options: [
    {
      name: "locale()",
      type: "() => string",
      description: "Reads the active locale (reactive signal).",
    },
    {
      name: 'locale("es")',
      type: "(value: string) => void",
      description: "Sets the active locale.",
    },
    {
      name: "addLang(obj)",
      type: "(obj: Record<string, Record<string, string>>) => void",
      description: "Registers/merges translation dictionaries per locale. Multiple calls and JSON imports are merged.",
    },
    {
      name: 't("key", vars?)',
      type: "(key: string, vars?: Record<string, string | number>) => () => string",
      description:
        "Returns a reactive getter for the key. Supports {name} interpolation. Fallback: current locale → en → key.",
    },
    {
      name: "Key convention",
      type: "simple words",
      description:
        "sigproui uses simple reserved keys (close, next, search...). App keys can be added in the same dictionaries; use your own prefix if you want to avoid collisions.",
    },
  ],
};
