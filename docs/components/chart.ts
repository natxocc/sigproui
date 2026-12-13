import { Chart } from "../../src/index.ts";
import type { ChartProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const data = [
  { label: "Ene", value: 32 },
  { label: "Feb", value: 48 },
  { label: "Mar", value: 61 },
  { label: "Abr", value: 55 },
  { label: "May", value: 78 },
];

const chartProps = (v: Record<string, string>): ChartProps =>
  ({
    type: v.type,
    data,
  }) as ChartProps;

export const chartPage: ComponentPage = {
  id: "chart",
  title: "Chart",
  description: "Gráficos SVG ligeros que usan los tokens --chart-*.",
  playground: {
    options: [
      {
        id: "type",
        label: "Tipo",
        values: [{ value: "bar" }, { value: "line" }],
      },
    ],
    render: (v) => div({ style: "width:100%;max-width:30rem" }, [Chart(chartProps(v))]),
    code: (v) => `Chart(${propsCode({ type: v.type, data: "[…]" })})`,
  },
  options: [
    {
      name: "data",
      type: "ChartDatum[]",
      description: "Pares label/value.",
    },
    {
      name: "type",
      type: '"bar" | "line"',
      default: '"bar"',
      description: "Tipo de gráfico.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
