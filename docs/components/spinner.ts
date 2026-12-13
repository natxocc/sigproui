import { Badge, Button, Spinner } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const spinnerProps = (v: Record<string, string>): Record<string, unknown> => ({
  size: v.size,
});

export const spinnerPage: ComponentPage = {
  id: "spinner",
  title: "Spinner",
  description:
    "Indicador de carga con tres tamaños, útil dentro de botones o badges.",
  playground: {
    options: [
      {
        id: "size",
        label: "Tamaño",
        values: [{ value: "sm" }, { value: "default" }, { value: "lg" }],
        default: "default",
      },
    ],
    render: (v) => Spinner(spinnerProps(v)),
    code: (v) => `Spinner(${propsCode(spinnerProps(v))})`,
  },
  examples: [
    {
      title: "Dentro de otros componentes",
      code: `Button({ disabled: true }, Spinner({ size: "sm" }), "Procesando…")
Badge({ variant: "secondary" }, Spinner({ size: "sm" }), "Sincronizando")`,
      element: div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
        Button({ disabled: true }, Spinner({ size: "sm" }), "Procesando…"),
        Badge(
          { variant: "secondary" },
          Spinner({ size: "sm" }),
          "Sincronizando",
        ),
      ]),
    },
  ],
  options: [
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Tamaño del indicador.",
    },
    {
      name: "label",
      type: "string",
      default: '"Cargando"',
      description: "Nombre accesible anunciado a lectores de pantalla.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
