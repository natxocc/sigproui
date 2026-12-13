import { Separator } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const separatorProps = (v: Record<string, string>): Record<string, unknown> => ({
  orientation: v.orientation,
  ...(v.decorative === "true" ? { decorative: true } : {}),
});

export const separatorPage: ComponentPage = {
  id: "separator",
  title: "Separator",
  description: "Línea divisoria horizontal o vertical.",
  playground: {
    options: [
      {
        id: "orientation",
        label: "Orientación",
        values: [{ value: "horizontal" }, { value: "vertical" }],
        hint: "Vertical necesita un contenedor con altura.",
      },
      {
        id: "decorative",
        label: "Decorativo",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Oculta el separador a lectores de pantalla.",
      },
    ],
    render: (v) =>
      div({ class: "sp-flex sp-items-center sp-gap-4 sp-h-12" }, [
        span("Uno"),
        Separator(separatorProps(v)),
        span("Dos"),
      ]),
    code: (v) => `Separator(${propsCode(separatorProps(v))})`,
  },
  examples: [
    {
      title: "Horizontal y vertical",
      code: `Separator()

div({ class: "sp-flex sp-items-center sp-gap-4 sp-h-12" }, [
  span("Uno"),
  Separator({ orientation: "vertical" }),
  span("Dos"),
])`,
      element: [
        Separator(),
        div({ class: "sp-flex sp-items-center sp-gap-4 sp-h-12" }, [
          span("Uno"),
          Separator({ orientation: "vertical" }),
          span("Dos"),
          Separator({ orientation: "vertical" }),
          span("Tres"),
        ]),
      ],
    },
  ],
  options: [
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description: "Dirección de la línea.",
    },
    {
      name: "decorative",
      type: "boolean",
      default: "false",
      description: "Si es decorativo se ignora por lectores de pantalla.",
    },
  ],
};
