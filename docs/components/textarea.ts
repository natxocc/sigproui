import { Textarea } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const textareaProps = (v: Record<string, string>): Record<string, unknown> => ({
  placeholder: "Escribe tu biografía…",
  ...(v.invalid === "true" ? { invalid: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const textareaPage: ComponentPage = {
  id: "textarea",
  title: "Textarea",
  description: "Área de texto multilínea con los mismos estados que Input.",
  playground: {
    options: [
      {
        id: "invalid",
        label: "Inválido",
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
    render: (v) => Textarea(textareaProps(v)),
    code: (v) => `Textarea(${propsCode(textareaProps(v))})`,
  },
  examples: [
    {
      title: "Con valor",
      code: `Textarea({ value: "Hola, soy Ada.", rows: 3 })`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [
        Textarea({ value: "Hola, soy Ada.", rows: 3 }),
      ]),
    },
  ],
  options: [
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
      name: "rows, placeholder, disabled…",
      type: "Atributos nativos",
      description: "Cualquier atributo del <textarea> se reenvía.",
    },
  ],
};
