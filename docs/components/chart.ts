import type { ComponentPage } from "../page.ts";

const salesDataCode = `const data = [
  { month: "Jan", sales: 42, profit: 24, costs: 18 },
  { month: "Feb", sales: 55, profit: 30, costs: 25 },
  { month: "Mar", sales: 38, profit: 18, costs: 20 },
  { month: "Apr", sales: 64, profit: 36, costs: 28 },
  { month: "May", sales: 72, profit: 40, costs: 32 },
  { month: "Jun", sales: 60, profit: 34, costs: 26 },
  { month: "Jul", sales: 80, profit: 48, costs: 32 },
  { month: "Aug", sales: 76, profit: 42, costs: 34 },
];`;

export const chartPage: ComponentPage = {
  id: "chart",
  title: "Chart",
  description: "Canvas charts with tooltip, legend toggle, animation and zoom on select.",
  demos: [
    {
      id: "line",
      label: "Line",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Chart } from "sigproui";

${salesDataCode}

const selected = signal("Click a point");

return div({ class: "flex flex-col gap-3 w-full" }, [
  Chart({
    type: "line",
    data,
    x: "month",
    y: [
      { key: "sales", label: "Sales", color: "#3b82f6" },
      { key: "profit", label: "Profit", color: "#22c55e" },
      { key: "costs", label: "Costs", color: "#f59e0b" },
    ],
    smooth: true,
    height: 340,
    "aria-label": "Sales chart",
    onSelect: (pt) => selected(pt.label + ": " + pt.values.map((v) => v.label + "=" + v.value).join(", ")),
  }),
  p({ class: "demo-desc" }, () => selected()),
]);`,
    },
    {
      id: "area",
      label: "Stacked area",
      code: `// import { Chart } from "sigproui";

${salesDataCode}

return Chart({
  type: "area",
  data,
  x: "month",
  y: [
    { key: "sales", label: "Sales", color: "#3b82f6" },
    { key: "profit", label: "Profit", color: "#22c55e" },
  ],
  stacked: true,
  smooth: true,
  height: 320,
  "aria-label": "Stacked area chart",
});`,
    },
    {
      id: "bars",
      label: "Horizontal bars",
      code: `// import { Chart } from "sigproui";

${salesDataCode}

return Chart({
  type: "bar",
  data,
  x: "month",
  y: [
    { key: "sales", label: "Sales", color: "#3b82f6" },
    { key: "profit", label: "Profit", color: "#22c55e" },
  ],
  horizontal: true,
  height: 360,
  "aria-label": "Horizontal bar chart",
});`,
    },
    {
      id: "scatter",
      label: "Scatter",
      code: `// import { Chart } from "sigproui";

return Chart({
  type: "scatter",
  data: [
    { x: 10, y: 20, z: 15 },
    { x: 25, y: 35, z: 28 },
    { x: 40, y: 18, z: 40 },
    { x: 55, y: 45, z: 32 },
    { x: 70, y: 30, z: 50 },
    { x: 85, y: 52, z: 44 },
  ],
  x: "x",
  y: [
    { key: "y", label: "Series A", color: "#3b82f6" },
    { key: "z", label: "Series B", color: "#22c55e" },
  ],
  zoom: "select",
  height: 320,
  "aria-label": "Scatter chart",
});`,
    },
    {
      id: "donut",
      label: "Donut",
      code: `// import { Chart } from "sigproui";

return Chart({
  type: "donut",
  data: [
    { label: "Chrome", total: 62 },
    { label: "Safari", total: 22 },
    { label: "Firefox", total: 10 },
    { label: "Other", total: 6 },
  ],
  name: "label",
  value: "total",
  height: 300,
  "aria-label": "Browser share",
});`,
    },
    {
      id: "multi-axis",
      label: "Multi-axis",
      code: `// import { Chart } from "sigproui";

${salesDataCode}

return Chart({
  type: "line",
  data,
  x: "month",
  y: [
    { key: "sales", label: "Sales (€)", color: "#3b82f6", type: "bar", yAxis: "left" },
    { key: "profit", label: "Profit (%)", color: "#22c55e", type: "line", yAxis: "right", smooth: true },
  ],
  height: 340,
  "aria-label": "Multi-axis chart",
});`,
    },
    {
      id: "bands",
      label: "Plot bands",
      code: `// import { Chart } from "sigproui";

${salesDataCode}

return Chart({
  type: "line",
  data,
  x: "month",
  y: [
    { key: "sales", label: "Sales", color: "#3b82f6", yAxis: "left" },
    { key: "profit", label: "Profit %", color: "#22c55e", yAxis: "right" },
  ],
  band: [
    { from: 60, to: 85, color: "#3b82f618", label: "Sales target", axis: "left" },
    { from: 35, to: 50, color: "#22c55e18", label: "Profit target", axis: "right" },
  ],
  height: 320,
  "aria-label": "Sales with bands",
});`,
    },
    {
      id: "reference",
      label: "Reference lines",
      code: `// import { Chart } from "sigproui";

${salesDataCode}

return Chart({
  type: "line",
  data,
  x: "month",
  y: [{ key: "sales", label: "Sales", color: "#3b82f6" }],
  line: [
    { value: 60, axis: "left", color: "#ef4444", width: 2, label: "Target", dash: [6, 4] },
    { value: 40, axis: "left", color: "#f59e0b", width: 1, label: "Min" },
  ],
  height: 320,
  "aria-label": "Sales with reference lines",
});`,
    },
  ],
  props: [
    { name: "type", type: '"line" | "area" | "bar" | "scatter" | "pie" | "donut"', description: "Chart type." },
    { name: "data", type: "T[] | (() => T[])", description: "Rows to render." },
    { name: "x", type: "string", description: "X/category key (cartesian charts)." },
    { name: "y", type: "string | string[] | ChartSeriesDef[]", description: "Series keys/defs. Each series can set type/color/yAxis (\"left\", \"right\", \"left2\", \"right3\"... unlimited per side)." },
    { name: "name / value", type: "string", description: "Label/value keys for pie/donut." },
    { name: "zoom", type: 'false | "x" | "select"', default: "false", description: "Brush-to-zoom on X axis. Double click to reset." },
    { name: "tooltip", type: "boolean", default: "true", description: "Show hover tooltip." },
    { name: "legend", type: "boolean", default: "true", description: "Show legend (click to toggle series)." },
    { name: "animate", type: "boolean", default: "true", description: "Animate on draw/data change." },
    { name: "stacked", type: "boolean", default: "false", description: "Stack bar/area series." },
    { name: "horizontal", type: "boolean", default: "false", description: "Horizontal bars (bar chart)." },
    { name: "smooth", type: "boolean", default: "false", description: "Smooth line/area curves." },
    { name: "grid", type: "boolean", default: "true", description: "Show horizontal grid lines." },
    { name: "band", type: "ChartBand | ChartBand[]", description: "Background bands. Each band: { from, to, color, label?, axis? }. axis: \"left\"|\"right\"|\"leftN\"|\"rightN\"|\"x\" (default \"left\")." },
    { name: "line", type: "ChartLine | ChartLine[]", description: "Reference lines. Each line: { value, axis?, color?, width?, label?, dash? }." },
    { name: "height", type: "number", default: "320", description: "Plot height in pixels." },
    { name: "points", type: "boolean", description: "Show point markers on line/scatter charts." },
    { name: "colors", type: "string[]", description: "Palette used for series." },
    { name: "formatY / formatX", type: "(value) => string", description: "Custom axis/tooltip value formatters." },
    { name: '"aria-label"', type: "string", description: "Accessible name for the chart canvas." },
  ],
  events: [
    { name: "onSelect", type: "(point: ChartPointEvent) => void", description: "Called when a data point/bar/slice is selected." },
  ],
};
