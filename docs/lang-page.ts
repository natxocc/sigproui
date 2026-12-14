import { addLang, locale, t } from "../src/index.ts";
import { Button } from "../src/index.ts";
import { div, p, span } from "./dom.ts";
import type { ComponentPage } from "./page.ts";

addLang({
  en: { greeting: "Hello", save: "Save", language: "Language" },
  es: { greeting: "Hola", save: "Guardar", language: "Idioma" },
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
    'Reactive i18n built into sigproui (import from "sigproui/lang" or "sigproui"). Register dictionaries with addLang, read/change locale with locale, and translate with t().',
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
        span({ class: "text-sm text-muted-foreground" }, () => `locale = ${locale()}`),
        p({ class: "text-lg font-medium" }, t("greeting")),
        div({}, [Button({ size: "sm" }, t("save"))]),
      ]);
    },
    code: (v) =>
      `import { addLang, locale, t } from "sigproui";
import { Button } from "sigproui";

addLang({
  en: { greeting: "Hello", save: "Save" },
  es: { greeting: "Hola",  save: "Guardar" },
});

locale(${JSON.stringify(v.locale ?? "en")});

div({ class: "flex flex-col gap-3" }, [
  span({}, () => \`locale = \${locale()}\`),
  p({}, t("greeting")),
  Button({ size: "sm" }, t("save")),
]);`,
  },
  examples: [
    {
      title: "Basic usage",
      code: `import { addLang, locale, t } from "sigproui";

addLang({
  en: { greeting: "Hello", save: "Save" },
  es: { greeting: "Hola",  save: "Guardar" },
});

locale();        // "en" (read)
locale("es");    // change locale

p({}, t("greeting")); // reactive: updates when locale changes`,
      element: div({ class: "flex flex-col gap-3" }, [
        div({ class: "flex items-center gap-2" }, [
          span({ class: "text-sm text-muted-foreground" }, () => `locale = ${locale()}`),
        ]),
        div({ class: "flex items-center gap-2" }, [pill("en", "EN"), pill("es", "ES")]),
        p({ class: "text-lg font-medium" }, t("greeting")),
        Button({ size: "sm" }, t("save")),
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
      description: "Registers/merges translation dictionaries per locale.",
    },
    {
      name: 't("key")',
      type: "(key: string) => () => string",
      description:
        "Returns a reactive getter for the key. Fallback is the key itself.",
    },
  ],
};
