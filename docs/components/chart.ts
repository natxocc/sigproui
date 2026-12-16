import { signal } from "sigpro";
import { Chart } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const data = [
  { month: "Jan", sales: 42, profit: 24, costs: 18 },
  { month: "Feb", sales: 55, profit: 30, costs: 25 },
  { month: "Mar", sales: 38, profit: 18, costs: 20 },
  { month: "Apr", sales: 64, profit: 36, costs: 28 },
  { month: "May", sales: 72, profit: 40, costs: 32 },
  { month: "Jun", sales: 60, profit: 34, costs: 26 },
  { month: "Jul", sales: 80, profit: 48, costs: 32 },
  { month: "Aug", sales: 76, profit: 42, costs: 34 },
];

export const chartPage: ComponentPage = {
  id: "chart",
  title: "Chart",
  description: "Canvas charts with tooltip, legend toggle, animation and zoom on select.",
  playground: {
    options: [
      { id: "type", label: "Type", values: [{ value: "line" }, { value: "area" }, { value: "bar" }, { value: "scatter" }] },
      { id: "stacked", label: "Stacked", values: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
      { id: "zoom", label: "Zoom", values: [{ value: "select" }, { value: "false", label: "off" }] },
      { id: "animate", label: "Animate", values: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
      { id: "smooth", label: "Smooth", values: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
      { id: "legend", label: "Legend", values: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
      { id: "tooltip", label: "Tooltip", values: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
      { id: "grid", label: "Grid", values: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
      { id: "horizontal", label: "Horizontal", values: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
    ],
    render: (v) => {
      const selected = signal("Click a point/bar");
      const isScatter = v.type === "scatter";
      const scatterData = [
        { x: 10, sales: 42, profit: 24, costs: 18 },
        { x: 20, sales: 55, profit: 30, costs: 25 },
        { x: 35, sales: 38, profit: 18, costs: 20 },
        { x: 50, sales: 64, profit: 36, costs: 28 },
        { x: 65, sales: 72, profit: 40, costs: 32 },
        { x: 80, sales: 60, profit: 34, costs: 26 },
      ];
      return div({ class: "grid gap-3 w-full" }, [
        Chart({
          type: v.type as any,
          data: (isScatter ? scatterData : data) as any,
          x: isScatter ? "x" : "month",
          y: [
            { key: "sales", label: "Sales", color: "#3b82f6" },
            { key: "profit", label: "Profit", color: "#22c55e" },
            { key: "costs", label: "Costs", color: "#f59e0b" },
          ],
          stacked: v.stacked === "true",
          zoom: v.zoom === "select" ? "select" : false,
          animate: v.animate === "true",
          smooth: v.smooth === "true",
          tooltip: v.tooltip === "true",
          legend: v.legend === "true",
          grid: v.grid === "true",
          horizontal: v.horizontal === "true",
          height: 340,
          "aria-label": "Sales chart",
          onSelect: (pt) => selected(`${pt.label}: ${pt.values.map(vv => `${vv.label}=${vv.value}`).join(", ")}`),
        }),
        p({ class: "demo-state" }, () => selected()),
      ]);
    },
    code: (v) => `Chart({
  type: "${v.type}",
  data,
  x: "month",
  y: [
    { key: "sales", label: "Sales", color: "#3b82f6" },
    { key: "profit", label: "Profit", color: "#22c55e" },
    { key: "costs", label: "Costs", color: "#f59e0b" },
  ],
  stacked: ${v.stacked},
  zoom: ${v.zoom === "select" ? '"select"' : "false"},
  animate: ${v.animate},
  smooth: ${v.smooth},
  tooltip: ${v.tooltip},
  legend: ${v.legend},
  grid: ${v.grid},
  horizontal: ${v.horizontal},
})`,
  },
  examples: [
    {
      title: "Scatter (XY)",
      code: `Chart({
  type: "scatter",
  data: [
    { x: 10, y: 20, z: 15 },
    { x: 25, y: 35, z: 28 },
    { x: 40, y: 18, z: 40 },
    { x: 55, y: 45, z: 32 },
    { x: 70, y: 30, z: 50 },
  ],
  x: "x",
  y: [
    { key: "y", label: "Series A", color: "#3b82f6" },
    { key: "z", label: "Series B", color: "#22c55e" },
  ],
  zoom: "select",
})`,
      element: Chart({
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
        tooltip: true,
        legend: true,
        animate: true,
        height: 320,
        "aria-label": "Scatter chart",
      }),
    },
    {
      title: "Donut",
      code: `Chart({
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
})`,
      element: Chart({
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
      }),
    },
    {
      title: "Multi-axis",
      code: `Chart({
  type: "line",
  data,
  x: "month",
  y: [
    { key: "sales",  label: "Sales (€)",  color: "#3b82f6", type: "bar",  yAxis: "left" },
    { key: "profit", label: "Profit (%)", color: "#22c55e", type: "line", yAxis: "right", smooth: true },
  ],
})`,
      element: Chart({
        type: "line",
        data,
        x: "month",
        y: [
          { key: "sales",  label: "Sales (€)",  color: "#3b82f6", type: "bar",  yAxis: "left" },
          { key: "profit", label: "Profit (%)", color: "#22c55e", type: "line", yAxis: "right", smooth: true },
        ],
        tooltip: true,
        legend: true,
        animate: true,
        height: 340,
        "aria-label": "Multi axis chart",
      }),
    },
    {
      title: "Bands (plot bands)",
      code: `Chart({
  type: "line",
  data,
  x: "month",
  y: [
    { key: "sales",  label: "Sales",    color: "#3b82f6", yAxis: "left" },
    { key: "profit", label: "Profit %", color: "#22c55e", yAxis: "right" },
  ],
  band: [
    { from: 60, to: 85, color: "#3b82f618", label: "Sales target",  axis: "left" },
    { from: 35, to: 50, color: "#22c55e18", label: "Profit target", axis: "right" },
  ],
})`,
      element: Chart({
        type: "line",
        data,
        x: "month",
        y: [
          { key: "sales",  label: "Sales",    color: "#3b82f6", yAxis: "left" },
          { key: "profit", label: "Profit %", color: "#22c55e", yAxis: "right" },
        ],
        band: [
          { from: 60, to: 85, color: "#3b82f618", label: "Sales target",  axis: "left" },
          { from: 35, to: 50, color: "#22c55e18", label: "Profit target", axis: "right" },
        ],
        tooltip: true,
        legend: true,
        animate: true,
        height: 300,
        "aria-label": "Sales with bands",
      }),
    },
    {
      title: "Reference lines",
      code: `Chart({
  type: "line",
  data,
  x: "month",
  y: [{ key: "sales", label: "Sales", color: "#3b82f6" }],
  line: [
    { value: 60, axis: "left", color: "#ef4444", width: 2, label: "Target", dash: [6, 4] },
    { value: 40, axis: "left", color: "#f59e0b", width: 1, label: "Min" },
  ],
})`,
      element: Chart({
        type: "line",
        data,
        x: "month",
        y: [{ key: "sales", label: "Sales", color: "#3b82f6" }],
        line: [
          { value: 60, axis: "left", color: "#ef4444", width: 2, label: "Target", dash: [6, 4] },
          { value: 40, axis: "left", color: "#f59e0b", width: 1, label: "Min" },
        ],
        tooltip: true,
        legend: true,
        animate: true,
        height: 300,
        "aria-label": "Sales with reference lines",
      }),
    },
  ],
  options: [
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
  ],
};
