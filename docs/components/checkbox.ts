import { Checkbox } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const checkboxProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.checked === "true" ? { checked: true } : {}),
  ...(v.indeterminate === "true" ? { indeterminate: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const checkboxPage: ComponentPage = {
  id: "checkbox",
  title: "Checkbox",
  description:
    "Checkbox nativo con visual propio; soporta controlado, no controlado e indeterminado.",
  playground: {
    options: [
      {
        id: "checked",
        label: "Marcado",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
      },
      {
        id: "indeterminate",
        label: "Indeterminado",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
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
      div({ class: "sp-inline-flex sp-items-center sp-gap-2 demo-inline" }, [Checkbox(checkboxProps(v)), "Acepto los términos"]),
    code: (v) => `Checkbox(${propsCode(checkboxProps(v))})`,
  },
  examples: [
    {
      title: "Estados",
      code: `Checkbox({ checked: true })
Checkbox({ indeterminate: true })
Checkbox({ disabled: true })
Checkbox({ checked: true, disabled: true })`,
      element: div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
        Checkbox({ checked: true }),
        Checkbox({ indeterminate: true }),
        Checkbox({ disabled: true }),
        Checkbox({ checked: true, disabled: true }),
      ]),
    },
  ],
  options: [
    {
      name: "checked",
      type: "boolean | (() => boolean)",
      description: "Estado controlado (getter reactivo) o inicial.",
    },
    {
      name: "onCheckedChange",
      type: "(checked: boolean) => void",
      description: "Se llama al cambiar el estado.",
    },
    {
      name: "indeterminate",
      type: "boolean | (() => boolean)",
      description: "Estado mixto (guion en vez de check).",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva la interacción.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
