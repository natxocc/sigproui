import { ToggleGroup } from "../../src/index.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "left", label: "Izquierda" },
  { value: "center", label: "Centro" },
  { value: "right", label: "Derecha" },
];

const toggleGroupProps = (v: Record<string, string>) => ({
  items,
  type: v.type as "single" | "multiple",
  variant: v.variant as "default" | "outline",
});

export const toggleGroupPage: ComponentPage = {
  id: "toggle-group",
  title: "ToggleGroup",
  description: "Grupo de toggles con selección simple o múltiple.",
  playground: {
    options: [
      {
        id: "type",
        label: "Selección",
        values: [{ value: "single" }, { value: "multiple" }],
      },
      {
        id: "variant",
        label: "Variante",
        values: [{ value: "default" }, { value: "outline" }],
      },
    ],
    render: (v) => ToggleGroup(toggleGroupProps(v)),
    code: (v) =>
      `ToggleGroup(${propsCode({ type: v.type, variant: v.variant, items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "ToggleGroupItem[]",
      description: "Valores, etiquetas e iconos de cada toggle.",
    },
    {
      name: "type",
      type: '"single" | "multiple"',
      default: '"single"',
      description: "Permite uno o varios seleccionados.",
    },
    {
      name: "value",
      type: "string | string[] | (() => …)",
      description: "Selección controlada o inicial.",
    },
    {
      name: "onValueChange",
      type: "(value) => void",
      description: "Se llama al cambiar la selección.",
    },
    {
      name: "variant / size",
      type: '"default" | "outline" / "sm" | "default" | "lg"',
      description: "Estilo y tamaño compartidos por los toggles.",
    },
  ],
};
