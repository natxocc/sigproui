import { Resizable } from "../../src/index.ts";
import type { ResizableProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const pane = (text: string, background: string): Element =>
  div(
    {
      class: "sp-grid sp-place-items-center sp-h-full sp-min-h-36",
      style: `background:${background};color:var(--muted-foreground);font-size:.8rem`,
    },
    text,
  );

const resizableProps = (v: Record<string, string>): ResizableProps =>
  ({
    first: pane("Panel A", "var(--muted)"),
    second: pane("Panel B", "var(--accent)"),
    direction: v.direction,
    defaultSize: Number(v.defaultSize),
    min: 20,
    max: 80,
  }) as ResizableProps;

export const resizablePage: ComponentPage = {
  id: "resizable",
  title: "Resizable",
  description:
    "Dos paneles redimensionables con ratón o flechas (Shift = pasos grandes).",
  playground: {
    options: [
      {
        id: "direction",
        label: "Dirección",
        values: [{ value: "horizontal" }, { value: "vertical" }],
      },
      {
        id: "defaultSize",
        label: "Tamaño inicial",
        values: [{ value: "30" }, { value: "40" }, { value: "60" }],
      },
    ],
    render: (v) => div({ class: "sp-w-full sp-max-w-136" }, [Resizable(resizableProps(v))]),
    code: (v) =>
      `Resizable(${propsCode({ first: "div(…)", second: "div(…)", direction: v.direction, defaultSize: Number(v.defaultSize), min: 20, max: 80 })})`,
  },
  options: [
    {
      name: "first / second",
      type: "Child",
      description: "Contenido de cada panel.",
    },
    {
      name: "direction",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description: "Eje del separador.",
    },
    {
      name: "defaultSize",
      type: "number",
      default: "50",
      description: "Porcentaje inicial del primer panel.",
    },
    {
      name: "min / max",
      type: "number",
      default: "15 / 85",
      description: "Límites del primer panel.",
    },
  ],
};
