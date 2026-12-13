import { Input } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const inputProps = (v: Record<string, string>): Record<string, unknown> => ({
  type: v.type,
  placeholder: "tu@email.com",
  ...(v.invalid === "true" ? { invalid: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const inputPage: ComponentPage = {
  id: "input",
  title: "Input",
  description:
    "Campo de texto auto-estilizado con foco, hover y estado inválido.",
  playground: {
    options: [
      {
        id: "type",
        label: "Tipo",
        values: [
          { value: "text" },
          { value: "email" },
          { value: "password" },
          { value: "search" },
        ],
        hint: "Tipo nativo del input.",
      },
      {
        id: "invalid",
        label: "Inválido",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Marca aria-invalid y pinta el borde en rojo.",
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
    render: (v) => Input(inputProps(v)),
    code: (v) => `Input(${propsCode(inputProps(v))})`,
  },
  examples: [
    {
      title: "Estados",
      code: `Input({ type: "email", placeholder: "tu@email.com" })
Input({ invalid: true, placeholder: "Campo inválido" })
Input({ disabled: true, placeholder: "Deshabilitado", value: "No editable" })`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [
        Input({ type: "email", placeholder: "tu@email.com" }),
        Input({ invalid: true, placeholder: "Campo inválido" }),
        Input({
          disabled: true,
          placeholder: "Deshabilitado",
          value: "No editable",
        }),
      ]),
    },
  ],
  options: [
    {
      name: "type",
      type: "string",
      default: '"text"',
      description: "Tipo nativo del input (text, email, password…).",
    },
    {
      name: "invalid",
      type: "boolean | (() => boolean)",
      description: "Marca el campo como inválido (estilo + aria-invalid).",
    },
    {
      name: "value",
      type: "string | (() => string)",
      description: "Valor controlado o inicial.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
    {
      name: "placeholder, disabled, id…",
      type: "Atributos nativos",
      description: "Cualquier atributo del <input> se reenvía.",
    },
  ],
};
