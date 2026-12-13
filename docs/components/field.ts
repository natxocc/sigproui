import { Field, Input, Textarea } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const fieldProps = (v: Record<string, string>): Record<string, unknown> => ({
  label: "Email",
  ...(v.description === "true"
    ? { description: "No compartimos tu email." }
    : {}),
  ...(v.required === "true" ? { required: true } : {}),
  ...(v.error === "true" ? { error: "Ese nombre ya está en uso." } : {}),
  ...(v.float === "true" ? { float: true } : {}),
});

export const fieldPage: ComponentPage = {
  id: "field",
  title: "Field",
  description:
    "Field une label + control, con descripción, error, required y float para inputs, selects, comboboxes y textareas.",
  playground: {
    options: [
      {
        id: "description",
        label: "Descripción",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
      },
      {
        id: "required",
        label: "Requerido",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Añade * al label y el atributo required.",
      },
      {
        id: "error",
        label: "Error",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Marca aria-invalid y muestra el mensaje.",
      },
      {
        id: "float",
        label: "Float",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Label dentro del control, sube al enfocar o rellenar.",
      },
    ],
    render: (v) =>
      div({ style: "max-width: 20rem;width:100%" }, [
        Field(
          fieldProps(v),
          v.float === "true"
            ? Textarea({ placeholder: "Escribe algo…" })
            : Input({ type: "email", placeholder: "tu@email.com" }),
        ),
      ]),
    code: (v) =>
      `Field(${propsCode(fieldProps(v))},\n  ${v.float === "true" ? "Textarea(…)" : 'Input({ type: "email" })'})`,
  },
  options: [
    {
      name: "label",
      type: "Child",
      description: "Etiqueta asociada automáticamente al control.",
    },
    {
      name: "description",
      type: "Child",
      description: "Texto de ayuda bajo el label (aria-describedby).",
    },
    {
      name: "error",
      type: "Child",
      description: "Mensaje de error; marca el control como inválido.",
    },
    {
      name: "required",
      type: "boolean",
      description: "Añade * al label y required al control.",
    },
    {
      name: "float",
      type: "boolean",
      description: "Label flotante dentro del control.",
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      default: '"vertical"',
      description: "Disposición de label y control.",
    },
  ],
};
