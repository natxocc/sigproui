import { signal } from "sigpro";
import { Combobox } from "../../src/index.ts";
import type { ComboboxProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const framework = signal<string | null>(null);

const items = [
  { value: "sigpro", label: "SigPro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "vue", label: "Vue (deshabilitado)", disabled: true },
];

const comboProps = (v: Record<string, string>): ComboboxProps =>
  ({
    value: framework,
    onValueChange: (next: string) => framework(next),
    placeholder: "Elige framework…",
    items,
    ...(v.creatable === "true" ? { creatable: true } : {}),
  }) as ComboboxProps;

export const comboboxPage: ComponentPage = {
  id: "combobox",
  title: "Combobox",
  description:
    "Select con búsqueda: escribe para filtrar y Enter para elegir. Con creatable puedes añadir un valor que no esté en la lista.",
  playground: {
    options: [
      {
        id: "creatable",
        label: "Creatable",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Muestra Crear «X» cuando lo escrito no existe.",
      },
    ],
    render: (v) => div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [Combobox(comboProps(v))]),
    code: (v) =>
      `Combobox(${propsCode({ ...comboProps(v), value: "framework", items: "[…]", onValueChange: "(v) => framework(v)" })})`,
  },
  examples: [
    {
      title: "Valor seleccionado",
      code: `Combobox({ value: framework, onValueChange: (v) => framework(v), items })`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [
        Combobox({
          value: framework,
          onValueChange: (v) => framework(v),
          items,
        }),
        p({ class: "demo-state" }, () => `value = ${framework() ?? "none"}`),
      ]),
    },
  ],
  options: [
    {
      name: "items",
      type: "ComboboxItem[]",
      description: "Valores, etiquetas y estado deshabilitado.",
    },
    {
      name: "value / onValueChange",
      type: "string | null | (() => …) y callback",
      description: "Selección controlada (getter) o inicial.",
    },
    {
      name: "creatable",
      type: "boolean",
      description: "Permite crear el valor escrito.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Texto cuando no hay selección.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva el campo.",
    },
  ],
};
