import type { PropValue } from "@natxocc/sigpro";

export type ChartType = "line" | "area" | "bar" | "pie" | "donut" | "scatter";
export type ChartXType = "category" | "number" | "time";
export type ChartDatum = Record<string, unknown>;

export type ChartYAxisId = "left" | "right" | `left${number}` | `right${number}`;

export interface ChartSeriesDef {
  key: string;
  label?: string;
  color?: string;
  type?: "line" | "area" | "bar" | "scatter";
  yAxis?: ChartYAxisId;
  smooth?: boolean;
}

export interface ChartPointEvent<T extends ChartDatum = ChartDatum> {
  index: number;
  label: string;
  row: T;
  values: { key: string; label: string; value: number; color: string }[];
}

export interface ChartBand {
  /** Start value on the y axis. */
  from: number;
  /** End value on the y axis. */
  to: number;
  /** Fill color (e.g. "#22c55e33"). */
  color: string;
  /** Optional centered label. */
  label?: string;
  /** Which axis the band is plotted against. Default "left". */
  axis?: ChartYAxisId | "x";
}

export interface ChartLine {
  /** Value on the axis where the line is drawn. */
  value: number;
  /** Axis to plot against. Default "left". */
  axis?: ChartYAxisId | "x";
  color?: string;
  width?: number;
  label?: string;
  /** Dash pattern, e.g. [4, 4]. */
  dash?: number[];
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
  /** Background band(s) plotted on an axis (like plot bands). */
  band?: ChartBand | ChartBand[];
  /** Reference line(s) plotted on an axis (like plot lines). */
  line?: ChartLine | ChartLine[];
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
  yAxis: ChartYAxisId;
  smooth: boolean;
}

export interface ChartRect { left: number; top: number; width: number; height: number; }
