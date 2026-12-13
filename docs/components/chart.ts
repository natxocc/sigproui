import { Chart } from "../../src/index.ts";
import type { ChartProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const data = [
  { label: "Jan", value: 32 },
  { label: "Feb", value: 48 },
  { label: "Mar", value: 61 },
  { label: "Apr", value: 55 },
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
  description: "Lightweight SVG charts using the --chart-* tokens.",
  playground: {
    options: [
      {
        id: "type",
        label: "Type",
        values: [{ value: "bar" }, { value: "line" }],
      },
    ],
    render: (v) => div({ class: "w-full max-w-120" }, [Chart(chartProps(v))]),
    code: (v) => `Chart(${propsCode({ type: v.type, data: "[…]" })})`,
  },
  options: [
    {
      name: "data",
      type: "ChartDatum[]",
      description: "label/value pairs.",
    },
    {
      name: "type",
      type: '"bar" | "line"',
      default: '"bar"',
      description: "Chart type.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
