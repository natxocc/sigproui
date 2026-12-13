import { RadioGroup } from "../../src/index.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "enterprise", label: "Enterprise" },
];

const radioProps = (v: Record<string, string>) => ({
  items,
  value: v.value,
  orientation: v.orientation as "vertical" | "horizontal",
});

export const radioGroupPage: ComponentPage = {
  id: "radio-group",
  title: "RadioGroup",
  description:
    "Grupo de radios basado en inputs nativos: navegación por teclado gratis.",
  playground: {
    options: [
      {
        id: "value",
        label: "Seleccionado",
        values: items.map((item) => ({ value: item.value })),
      },
      {
        id: "orientation",
        label: "Orientación",
        values: [{ value: "vertical" }, { value: "horizontal" }],
      },
    ],
    render: (v) => RadioGroup(radioProps(v)),
    code: (v) =>
      `RadioGroup(${propsCode({ items: "[…]", value: v.value, orientation: v.orientation })})`,
  },
  options: [
    {
      name: "items",
      type: "RadioItem[]",
      description: "Valores, etiquetas y estado deshabilitado de cada opción.",
    },
    {
      name: "value",
      type: "string | null | (() => …)",
      description: "Selección controlada o inicial.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "Se llama al cambiar la selección.",
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      default: '"vertical"',
      description: "Disposición del grupo.",
    },
    {
      name: "name",
      type: "string",
      description: "Atributo name compartido por los radios.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva todas las opciones.",
    },
  ],
};
