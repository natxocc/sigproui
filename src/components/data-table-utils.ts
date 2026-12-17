import { h } from "sigpro";
import type { DataTableSize } from "./data-table-types.ts";

export const ROW_H: Record<DataTableSize, number> = { sm: 32, default: 40, lg: 48 };
export const LEAD_W = 44;
export const OVERSCAN = 6;

export const getVal = (row: unknown, key: string): unknown =>
  (row as Record<string, unknown>)?.[key];
export const toStr = (v: unknown): string => (v == null ? "" : String(v));
// One shared collator: constructing options per comparison made large string
// sorts ~40x slower.
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});
export const cmp = (a: unknown, b: unknown): number => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const na = Number(a),
    nb = Number(b);
  if (
    a !== "" &&
    b !== "" &&
    !Number.isNaN(na) &&
    !Number.isNaN(nb) &&
    typeof a !== "boolean" &&
    typeof b !== "boolean"
  )
    return na - nb;
  return collator.compare(toStr(a), toStr(b));
};
export const csvEscape = (v: unknown): string => {
  const s = toStr(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export const download = (name: string, content: string, type: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const pad2 = (n: number) => String(n).padStart(2, "0");
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const parseIso = (v: string | undefined): Date | null => {
  if (!v) return null;
  const [y, m, d] = v.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

export const FUNNEL = (): Element =>
  h(
    "svg",
    {
      class: "sp-dt-filter-icon",
      viewBox: "0 0 24 24",
      width: "13",
      height: "13",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z" }),
  );
