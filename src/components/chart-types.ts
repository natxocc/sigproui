import type { PropValue } from "sigpro";

export type ChartType = "line" | "area" | "bar" | "pie" | "donut" | "scatter";
export type ChartXType = "category" | "number" | "time";
export type ChartDatum = Record<string, unknown>;

export interface ChartSeriesDef {
  key: string;
  label?: string;
  color?: string;
  type?: "line" | "area" | "bar" | "scatter";
  yAxis?: "left" | "right" | "left2" | "right2";
}

export interface ChartPointEvent<T extends ChartDatum = ChartDatum> {
  index: number;
  label: string;
  row: T;
  values: { key: string; label: string; value: number; color: string }[];
}

export interface ChartProps<T extends ChartDatum = ChartDatum> {
  type: ChartType;
  data: T[] | (() => T[]);
  x?: string; // key for cartesian
  y?: string | string[] | ChartSeriesDef[];
  name?: string; // pie/donut
  value?: string; // pie/donut
  height?: number;
  stacked?: boolean;
  horizontal?: boolean;
  smooth?: boolean;
  points?: boolean;
  tooltip?: boolean;
  legend?: boolean;
  grid?: boolean;
  animate?: boolean;
  zoom?: boolean | "x" | "select";
  colors?: string[];
  formatY?: (v: number) => string;
  formatX?: (v: unknown) => string;
  "aria-label"?: string;
  class?: PropValue<string>;
  onSelect?: (point: ChartPointEvent<T>) => void;
  [key: string]: unknown;
}

export interface NormalizedSeries {
  key: string;
  label: string;
  color: string;
  type: "line" | "area" | "bar" | "scatter";
  yAxis: "left" | "right" | "left2" | "right2";
}

export interface ChartRect { left: number; top: number; width: number; height: number; }
