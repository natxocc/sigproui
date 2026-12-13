import { signal } from "sigpro";
import { Select } from "../../src/index.ts";
import type { SelectProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const frameworks = [
  { value: "sigpro", label: "SigPro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "vue", label: "Vue", disabled: true },
];

const value = signal<string | null>(null);

const selectProps = (v: Record<string, string>): Record<string, unknown> => ({
  value,
  onValueChange: (next: string) => value(next),
  placeholder: "Elige framework…",
  items: frameworks,
  side: v.side,
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const selectPage: ComponentPage = {
  id: "select",
  title: "Select",
  description:
    "Listbox accesible: flechas, Home/End, Enter/Espacio y typeahead. Se cierra con Escape o click fuera.",
  playground: {
    options: [
      {
        id: "side",
        label: "Apertura",
        values: [{ value: "bottom" }, { value: "top" }],
        hint: "Lado donde se despliega el menú.",
      },
      {
        id: "disabled",
        label: "Deshabilitado",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
      },
    ],
    render: (v) =>
      div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [Select(selectProps(v) as SelectProps)]),
    code: (v) =>
      `Select(${propsCode({ ...selectProps(v), value: "framework", items: "[…]", onValueChange: "() => …" })})`,
  },
  examples: [
    {
      title: "Valor reactivo",
      code: `const framework = signal(null);

Select({
  value: framework,
  onValueChange: (v) => framework(v),
  placeholder: "Elige framework…",
  items: [
    { value: "sigpro", label: "SigPro" },
    { value: "react", label: "React" },
    { value: "vue", label: "Vue", disabled: true },
  ],
})`,
      element: [
        div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [
          Select({
            value,
            onValueChange: (v) => value(v),
            placeholder: "Elige framework…",
            items: frameworks,
          }),
        ]),
        p({ class: "demo-state" }, () => `value = ${value() ?? "none"}`),
      ],
    },
  ],
  options: [
    {
      name: "items",
      type: "SelectItem[]",
      description: "Valores, etiquetas y estado deshabilitado de cada opción.",
    },
    {
      name: "value",
      type: "string | null | (() => …)",
      description: "Selección controlada (getter reactivo) o inicial.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "Se llama al elegir una opción.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Texto cuando no hay selección.",
    },
    {
      name: "side",
      type: '"top" | "bottom"',
      default: '"bottom"',
      description: "Lado donde se despliega el menú.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva el select.",
    },
  ],
};
