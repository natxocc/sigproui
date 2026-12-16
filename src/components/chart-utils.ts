import type { ChartDatum, ChartYAxisId, NormalizedSeries } from "./chart-types.ts";

export const PALETTE = [
  "#3b82f6",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
];

export function resolveColor(color: string, el: HTMLElement): string {
  if (!color.startsWith("var(")) return color;
  const m = color.match(/,\s*([^)]+)\)\s*$/);
  const fallback = m?.[1]?.trim();
  const vm = color.match(/var\((--[^,)]+)/);
  const varName = vm?.[1];
  if (varName) {
    const v = getComputedStyle(el).getPropertyValue(varName).trim();
    if (v) return v;
  }
  return fallback || "#3b82f6";
}

export function readData<T>(data: T[] | (() => T[])): T[] {
  return typeof data === "function" ? (data as () => T[])() : data;
}

export function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeSeries(y: string | string[] | { key: string; label?: string; color?: string; type?: "line" | "area" | "bar" | "scatter"; yAxis?: string; smooth?: boolean }[] | undefined, fallbackType: "line" | "area" | "bar" | "scatter", colors: string[], smoothDefault = false): NormalizedSeries[] {
  const list = y == null ? [] : Array.isArray(y) ? y : [y];
  return list.map((item, i) => {
    if (typeof item === "string") return { key: item, label: item, color: colors[i % colors.length]!, type: fallbackType, yAxis: "left" as ChartYAxisId, smooth: smoothDefault };
    return { key: item.key, label: item.label ?? item.key, color: item.color ?? colors[i % colors.length]!, type: (item.type ?? fallbackType) as any, yAxis: ((item.yAxis ?? "left") as ChartYAxisId), smooth: item.smooth ?? smoothDefault };
  });
}

export function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
}

export function yTicks(max: number, count = 4): number[] {
  const m = niceMax(max);
  const out: number[] = [];
  for (let i = 0; i <= count; i++) out.push((m * i) / count);
  return out;
}

export function yTicksRange(min: number, max: number, count = 4): number[] {
  if (max === min) { max = min + 1; }
  const span = max - min;
  const pow = Math.pow(10, Math.floor(Math.log10(span || 1)));
  const n = span / pow;
  const stepNice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  const step = (stepNice * pow) / (count / 4);
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) {
    if (v >= min - step * 0.001 && v <= max + step * 0.001) out.push(Number(v.toFixed(10)));
    if (out.length > 8) break;
  }
  if (out.length < 2) return [min, max];
  return out;
}

export function clamp(n: number, a: number, b: number): number { return Math.max(a, Math.min(b, n)); }

export function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }

export function formatNum(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1000000) return (v / 1000000).toFixed(1) + "M";
  if (abs >= 1000) return (v / 1000).toFixed(1) + "k";
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

export function pieArcs(values: number[]) {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
  let angle = -Math.PI / 2;
  return values.map((v) => {
    const a0 = angle;
    const a1 = angle + (Math.max(0, v) / total) * Math.PI * 2;
    angle = a1;
    return { a0, a1, value: v, total };
  });
}

export function arcPath(cx: number, cy: number, r: number, r0: number, a0: number, a1: number): string {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (r: number, a: number) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const [x0, y0] = p(r, a0);
  const [x1, y1] = p(r, a1);
  const [x2, y2] = p(r0, a1);
  const [x3, y3] = p(r0, a0);
  if (r0 <= 0) return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} L ${cx} ${cy} Z`;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 ${large} 0 ${x3} ${y3} Z`;
}

export function catLabel(row: ChartDatum, xKey: string | undefined, i: number, fmt?: (v: unknown) => string): string {
  const raw = xKey ? row[xKey] : i;
  return fmt ? fmt(raw) : String(raw ?? i);
}
