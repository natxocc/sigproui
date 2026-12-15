import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { Button } from "./button.ts";
import { Checkbox } from "./checkbox.ts";
import { ContextMenu } from "./context-menu.ts";
import { DatePicker } from "./date-picker.ts";
import { Input } from "./input.ts";
import type { MenuEntry } from "./menu.ts";
import { Pagination } from "./pagination.ts";
import { Popover } from "./popover.ts";
import { Select } from "./select.ts";

export type DataTableSize = "sm" | "default" | "lg";
export type DataTableMode = "virtual" | "pagination";
export type DataTableSelect = "single" | "multiple" | false;
export type SortDir = "asc" | "desc";
export type FilterType = "text" | "number" | "date" | "select";

export interface DataTableFilterOption {
  value: string;
  label: string;
}

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: Child;
  cell?: (row: Row) => Child;
  /** Fixed footer content, or a function receiving the filtered rows. */
  footer?: Child | ((rows: Row[]) => Child);
  align?: "left" | "center" | "right";
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  sortValue?: (row: Row) => unknown;
  filter?: FilterType | { type: FilterType; options?: DataTableFilterOption[] };
  filterOptions?: DataTableFilterOption[];
  visible?: boolean;
  pinned?: "left" | "right" | false;
  class?: string;
}

export interface DataTableSort {
  key: string;
  dir: SortDir;
}

export interface DataTableFilter {
  type: FilterType;
  value: string;
  value2?: string;
}

export interface DataTableRange {
  /** First row of the range (leaf index). */
  r1: number;
  /** First column of the range (visible column index). */
  c1: number;
  /** Last row of the range (leaf index). */
  r2: number;
  /** Last column of the range (visible column index). */
  c2: number;
}

export interface DataTableCellRef<Row = Record<string, unknown>> {
  row: Row;
  /** Index of the row in the original `rows` array. */
  rowIndex: number;
  key: string;
  value: unknown;
}

export interface DataTableSelection<Row = Record<string, unknown>> {
  /** Unique rows touched by the selection (checkboxes and cell range). */
  rows: Row[];
  rowIndexes: number[];
  /** One entry per selected cell, with the raw value. */
  cells: DataTableCellRef<Row>[];
  /** Keys of the selected columns. */
  columns: string[];
  /** Cell range in leaf-row / visible-column indexes, if any. */
  range: DataTableRange | null;
  count: number;
}

export interface DataTableProps<Row = Record<string, unknown>> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  rowKey?: (row: Row, index: number) => string | number;
  size?: DataTableSize;
  mode?: DataTableMode;
  /** Viewport height in px (virtual mode). Default 420. */
  height?: number | string;
  pageSize?: number;
  /** Column keys pinned to the left. Columns may also set `pinned`. */
  pin?: string[];
  /** Scale columns to fill the available width. Default true. */
  autofit?: boolean;
  /** Checkbox selection column: single, multiple, or false. Default false. */
  select?: DataTableSelect;
  /** Excel-like cell range selection. Default true. */
  cellSelection?: boolean;
  /** Restrict the global filter to one key; otherwise all visible columns. */
  filterKey?: string;
  filterPlaceholder?: string;
  groupBy?: string[];
  stickyHeader?: boolean;
  empty?: Child;
  loading?: boolean | (() => boolean);
  onSelectionChange?: (selection: DataTableSelection<Row>) => void;
  onRowAction?: (row: Row) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

type RowNode<Row> =
  | {
      kind: "group";
      key: string;
      level: number;
      value: unknown;
      count: number;
      path: string;
    }
  | {
      kind: "row";
      row: Row;
      rowIndex: number;
      level: number;
      leafIndex: number;
    };

type Leaf<Row> = {
  node: Extract<RowNode<Row>, { kind: "row" }>;
  row: Row;
  rowIndex: number;
  leafIndex: number;
  key: string | number;
};

type CtxTarget =
  | { kind: "header"; colKey: string; colIndex: number }
  | { kind: "cell"; colKey: string; leafIndex: number; colIndex: number }
  | null;

const ROW_H: Record<DataTableSize, number> = { sm: 32, default: 40, lg: 48 };
const LEAD_W = 44;
const OVERSCAN = 6;

const getVal = (row: unknown, key: string): unknown =>
  (row as Record<string, unknown>)?.[key];
const toStr = (v: unknown): string => (v == null ? "" : String(v));
const cmp = (a: unknown, b: unknown): number => {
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
  return toStr(a).localeCompare(toStr(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
};
const csvEscape = (v: unknown): string => {
  const s = toStr(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const download = (name: string, content: string, type: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const pad2 = (n: number) => String(n).padStart(2, "0");
const isoDate = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseIso = (v: string | undefined): Date | null => {
  if (!v) return null;
  const [y, m, d] = v.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

const FUNNEL = (): Element =>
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

/**
 * DataTable — virtualized data grid.
 *
 *   DataTable({
 *     columns,
 *     rows,
 *     pin: ["name"],
 *     select: "multiple",
 *     groupBy: ["team"],
 *     onSelectionChange: (s) => console.log(s.cells),
 *   })
 */
export function DataTable<Row = Record<string, unknown>>(
  props: DataTableProps<Row>,
): Element {
  const {
    columns: initialColumns,
    rows,
    rowKey,
    size = "default",
    mode: modeProp,
    height = 420,
    pageSize: pageSizeProp,
    pin = [],
    autofit = true,
    select = false,
    cellSelection = true,
    filterKey,
    filterPlaceholder = "Search…",
    groupBy = [],
    stickyHeader = true,
    empty = "No results.",
    loading,
    onSelectionChange,
    onRowAction,
    class: cls,
    ...rest
  } = props;

  const mode: DataTableMode =
    modeProp ?? (pageSizeProp != null ? "pagination" : "virtual");
  const pageSize = pageSizeProp ?? 20;
  const rowH = ROW_H[size] ?? ROW_H.default;

  const pinSet = new Set(pin);
  const colState = signal(
    initialColumns.map((c) => ({
      ...c,
      visible: c.visible !== false,
      pinned: pinSet.has(c.key) ? ("left" as const) : (c.pinned ?? false),
    })),
  );
  const allCols = () => colState();
  const visibleCols = () => {
    const all = colState().filter((c) => c.visible !== false);
    return [
      ...all.filter((c) => c.pinned === "left"),
      ...all.filter((c) => !c.pinned),
      ...all.filter((c) => c.pinned === "right"),
    ];
  };

  const globalQuery = signal("");
  const colFilters = signal<Record<string, DataTableFilter>>({});
  const sorts = signal<DataTableSort[]>([]);
  const collapsed = signal<Set<string>>(new Set());
  const page = signal(1);
  const scrollTop = signal(0);
  const viewportH = signal(typeof height === "number" ? height : 420);
  const viewportW = signal(0);
  const autofitState = signal(autofit);
  const selectedRows = signal<Set<string | number>>(new Set());
  const anchor = signal<{ r: number; c: number } | null>(null);
  const focus = signal<{ r: number; c: number } | null>(null);
  const dragging = signal(false);
  const ctx = signal<CtxTarget>(null);
  const dragCol = signal<string | null>(null);
  let viewportEl: HTMLElement | null = null;

  const isLoading = () =>
    typeof loading === "function" ? loading() : !!loading;
  const keyOf = (row: Row, index: number): string | number =>
    rowKey ? rowKey(row, index) : index;
  const getFilter = (c: DataTableColumn<Row>): FilterType | null =>
    !c.filter ? null : typeof c.filter === "string" ? c.filter : c.filter.type;
  const getFilterOptions = (c: DataTableColumn<Row>) =>
    typeof c.filter === "object" && c.filter.options
      ? c.filter.options
      : (c.filterOptions ?? []);
  const leadWidth = () => (select ? LEAD_W : 0);

  /* ---- pipeline: filter → sort → group -------------------------------- */

  const filtered = (): { row: Row; rowIndex: number }[] => {
    const gq = globalQuery().trim().toLowerCase();
    const f = colFilters();
    const colsAll = allCols();
    const out: { row: Row; rowIndex: number }[] = [];
    rows.forEach((row, rowIndex) => {
      if (gq) {
        if (filterKey) {
          if (!toStr(getVal(row, filterKey)).toLowerCase().includes(gq))
            return;
        } else if (
          !colsAll.some(
            (c) =>
              c.visible !== false &&
              toStr(getVal(row, c.key)).toLowerCase().includes(gq),
          )
        )
          return;
      }
      let ok = true;
      for (const col of colsAll) {
        const ff = f[col.key];
        if (!ff || (ff.value === "" && !ff.value2)) continue;
        const raw = getVal(row, col.key);
        const sv = toStr(raw).toLowerCase();
        if (ff.type === "text" || ff.type === "select") {
          if (ff.value && !sv.includes(ff.value.toLowerCase())) {
            ok = false;
            break;
          }
        } else if (ff.type === "number") {
          const n = Number(raw);
          const min = ff.value !== "" ? Number(ff.value) : null;
          const max = ff.value2 ? Number(ff.value2) : null;
          if (min !== null && !Number.isNaN(min) && !(n >= min)) {
            ok = false;
            break;
          }
          if (max !== null && !Number.isNaN(max) && !(n <= max)) {
            ok = false;
            break;
          }
        } else if (ff.type === "date") {
          const dv = toStr(raw);
          if (ff.value && dv < ff.value) {
            ok = false;
            break;
          }
          if (ff.value2 && dv > ff.value2) {
            ok = false;
            break;
          }
        }
      }
      if (ok) out.push({ row, rowIndex });
    });
    return out;
  };

  const sortedRows = (): { row: Row; rowIndex: number }[] => {
    const srt = sorts();
    const list = filtered();
    if (!srt.length) return list;
    const colsAll = allCols();
    const decorated = list.map((item, i) => ({ ...item, i }));
    decorated.sort((a, b) => {
      for (const { key, dir } of srt) {
        const col = colsAll.find((c) => c.key === key);
        const av = col?.sortValue ? col.sortValue(a.row) : getVal(a.row, key);
        const bv = col?.sortValue ? col.sortValue(b.row) : getVal(b.row, key);
        const r = cmp(av, bv);
        if (r !== 0) return dir === "asc" ? r : -r;
      }
      return a.i - b.i;
    });
    return decorated.map((d) => ({ row: d.row, rowIndex: d.rowIndex }));
  };

  const view = (): RowNode<Row>[] => {
    const src = sortedRows();
    const keys = groupBy.filter(Boolean);
    if (!keys.length)
      return src.map(({ row, rowIndex }, i) => ({
        kind: "row" as const,
        row,
        rowIndex,
        level: 0,
        leafIndex: i,
      }));
    const out: RowNode<Row>[] = [];
    const closed = collapsed();
    let leaf = 0;
    const build = (
      items: { row: Row; rowIndex: number }[],
      level: number,
      path: string,
    ) => {
      if (level >= keys.length) {
        for (const item of items) {
          out.push({
            kind: "row",
            row: item.row,
            rowIndex: item.rowIndex,
            level,
            leafIndex: leaf++,
          });
        }
        return;
      }
      const k = keys[level]!;
      const map = new Map<string, { row: Row; rowIndex: number }[]>();
      for (const item of items) {
        const val = toStr(getVal(item.row, k));
        if (!map.has(val)) map.set(val, []);
        map.get(val)!.push(item);
      }
      for (const [val, children] of map) {
        const p = path ? `${path}|${k}=${val}` : `${k}=${val}`;
        out.push({
          kind: "group",
          key: k,
          level,
          value: val,
          count: children.length,
          path: p,
        });
        if (!closed.has(p)) build(children, level + 1, p);
      }
    };
    build(src, 0, "");
    // Leaf indexes must be sequential across the whole tree.
    let n = 0;
    for (const node of out) if (node.kind === "row") node.leafIndex = n++;
    return out;
  };

  const leafRows = (): Leaf<Row>[] =>
    view()
      .filter(
        (n): n is Extract<RowNode<Row>, { kind: "row" }> => n.kind === "row",
      )
      .map((node) => ({
        node,
        row: node.row,
        rowIndex: node.rowIndex,
        leafIndex: node.leafIndex,
        key: keyOf(node.row, node.rowIndex),
      }));

  const leafCount = () => leafRows().length;

  const totalPages = () =>
    mode !== "pagination"
      ? 1
      : Math.max(1, Math.ceil(leafCount() / Math.max(1, pageSize)));

  const pagedView = (): RowNode<Row>[] => {
    const v = view();
    if (mode !== "pagination") return v;
    const p = clamp(page(), 1, totalPages());
    const start = (p - 1) * pageSize;
    const end = start + pageSize;
    const out: RowNode<Row>[] = [];
    const stack: RowNode<Row>[] = [];
    for (const node of v) {
      if (node.kind === "group") {
        stack[node.level] = node;
        stack.length = node.level + 1;
        continue;
      }
      if (node.leafIndex < start) continue;
      if (node.leafIndex >= end) break;
      for (let l = 0; l < node.level; l++) {
        const g = stack[l];
        if (g && !out.includes(g)) out.push(g);
      }
      out.push(node);
    }
    return out;
  };

  const displayRows = (): RowNode<Row>[] =>
    mode === "pagination" ? pagedView() : view();

  const windowed = () => {
    const v = displayRows();
    const total = v.length;
    if (mode !== "virtual")
      return { items: v, top: 0, bottom: 0, total, start: 0 };
    const st = scrollTop();
    const vh = viewportH();
    let start = Math.floor(st / rowH) - OVERSCAN;
    let end = Math.ceil((st + vh) / rowH) + OVERSCAN;
    if (start < 0) start = 0;
    if (end > total) end = total;
    return {
      items: v.slice(start, end),
      top: start * rowH,
      bottom: Math.max(0, (total - end) * rowH),
      total,
      start,
    };
  };

  /* ---- column widths (autofit) ---------------------------------------- */

  let widthCacheKey = "";
  let widthCache: Map<string, number> | null = null;
  const colWidths = (): Map<string, number> => {
    const cols = visibleCols();
    const key =
      `${viewportW()}|${autofitState()}|` +
      cols.map((c) => `${c.key}:${c.width ?? ""}:${c.minWidth ?? ""}`).join(",");
    if (key === widthCacheKey && widthCache) return widthCache;
    const base = cols.map((c) => c.width ?? 140);
    const map = new Map<string, number>();
    if (!autofitState() || viewportW() <= 0) {
      cols.forEach((c, i) => map.set(c.key, base[i]!));
    } else {
      const avail = Math.max(160, viewportW() - leadWidth() - 2);
      const total = base.reduce((a, b) => a + b, 0) || 1;
      const factor = avail / total;
      cols.forEach((c, i) => {
        const min = c.minWidth ?? 56;
        map.set(c.key, Math.max(min, Math.round(base[i]! * factor)));
      });
    }
    widthCacheKey = key;
    widthCache = map;
    return map;
  };
  const widthOf = (col: DataTableColumn<Row>): number =>
    colWidths().get(col.key) ?? col.width ?? 140;
  const tableWidth = () =>
    leadWidth() + visibleCols().reduce((s, c) => s + widthOf(c), 0);
  const leftOffset = (ci: number): number => {
    const cs = visibleCols();
    let x = leadWidth();
    for (let i = 0; i < ci; i++) {
      const c = cs[i];
      if (c?.pinned === "left") x += widthOf(c);
    }
    return x;
  };
  const rightOffset = (ci: number): number => {
    const cs = visibleCols();
    let x = 0;
    for (let i = cs.length - 1; i > ci; i--) {
      const c = cs[i];
      if (c?.pinned === "right") x += widthOf(c);
    }
    return x;
  };

  const headStyle = (col: DataTableColumn<Row>, ci: number): string => {
    let s = `width:${widthOf(col)}px`;
    if (col.minWidth) s += `;min-width:${col.minWidth}px`;
    const sticky = stickyHeader || !!col.pinned;
    if (sticky) s += ";position:sticky";
    if (stickyHeader) s += ";top:0";
    if (col.pinned === "left") s += `;left:${leftOffset(ci)}px`;
    else if (col.pinned === "right") s += `;right:${rightOffset(ci)}px`;
    return s;
  };
  const footStyle = (col: DataTableColumn<Row>, ci: number): string => {
    let s = `width:${widthOf(col)}px;position:sticky;bottom:0`;
    if (col.minWidth) s += `;min-width:${col.minWidth}px`;
    if (col.pinned === "left") s += `;left:${leftOffset(ci)}px`;
    else if (col.pinned === "right") s += `;right:${rightOffset(ci)}px`;
    return s;
  };
  const bodyStyle = (col: DataTableColumn<Row>, ci: number): string => {
    let s = `width:${widthOf(col)}px`;
    if (col.minWidth) s += `;min-width:${col.minWidth}px`;
    if (col.pinned === "left")
      s += `;position:sticky;left:${leftOffset(ci)}px`;
    else if (col.pinned === "right")
      s += `;position:sticky;right:${rightOffset(ci)}px`;
    return s;
  };
  const leadHeadStyle = () =>
    `width:${LEAD_W}px;min-width:${LEAD_W}px;position:sticky;left:0;${
      stickyHeader ? "top:0;" : ""
    }z-index:8`;
  const leadBodyStyle = () =>
    `width:${LEAD_W}px;min-width:${LEAD_W}px;position:sticky;left:0;z-index:5`;
  const leadFootStyle = () =>
    `width:${LEAD_W}px;min-width:${LEAD_W}px;position:sticky;left:0;bottom:0;z-index:8`;

  /* ---- selection ------------------------------------------------------- */

  const maxLeaf = () => Math.max(0, leafCount() - 1);
  const maxCol = () => Math.max(0, visibleCols().length - 1);

  const isCellSelected = (leafIndex: number, ci: number): boolean => {
    const a = anchor();
    const f = focus();
    if (!a || !f) return false;
    return (
      leafIndex >= Math.min(a.r, f.r) &&
      leafIndex <= Math.max(a.r, f.r) &&
      ci >= Math.min(a.c, f.c) &&
      ci <= Math.max(a.c, f.c)
    );
  };

  const setCell = (r: number, c: number, extend = false) => {
    const rr = clamp(r, 0, maxLeaf());
    const cc = clamp(c, 0, maxCol());
    focus({ r: rr, c: cc });
    if (!extend || !anchor()) anchor({ r: rr, c: cc });
  };

  const selectionData = (): DataTableSelection<Row> => {
    const cs = visibleCols();
    const leaves = leafRows();
    const rowsSel = selectedRows();
    const rowMap = new Map<number, Row>();
    const rowIndexes: number[] = [];
    const addRow = (leaf: Leaf<Row>) => {
      if (rowMap.has(leaf.rowIndex)) return;
      rowMap.set(leaf.rowIndex, leaf.row);
      rowIndexes.push(leaf.rowIndex);
    };
    for (const leaf of leaves) if (rowsSel.has(leaf.key)) addRow(leaf);

    const cells: DataTableCellRef<Row>[] = [];
    let range: DataTableRange | null = null;
    const a = anchor();
    const f = focus();
    if (a && f && cs.length && leaves.length) {
      const r1 = clamp(Math.min(a.r, f.r), 0, leaves.length - 1);
      const r2 = clamp(Math.max(a.r, f.r), 0, leaves.length - 1);
      const c1 = clamp(Math.min(a.c, f.c), 0, cs.length - 1);
      const c2 = clamp(Math.max(a.c, f.c), 0, cs.length - 1);
      range = { r1, c1, r2, c2 };
      for (let r = r1; r <= r2; r++) {
        const leaf = leaves[r];
        if (!leaf) continue;
        addRow(leaf);
        for (let c = c1; c <= c2; c++) {
          const col = cs[c];
          if (!col) continue;
          cells.push({
            row: leaf.row,
            rowIndex: leaf.rowIndex,
            key: col.key,
            value: getVal(leaf.row, col.key),
          });
        }
      }
    }
    const columns = range
      ? cs.slice(range.c1, range.c2 + 1).map((c) => c.key)
      : [];
    return {
      rows: [...rowMap.values()],
      rowIndexes,
      cells,
      columns,
      range,
      count: cells.length || rowMap.size,
    };
  };

  const fireSelection = () => onSelectionChange?.(selectionData());

  const rangeText = (): string => {
    const cs = visibleCols();
    const leaves = leafRows();
    const a = anchor();
    const f = focus();
    if (!a || !f || !cs.length || !leaves.length) return "";
    const r1 = clamp(Math.min(a.r, f.r), 0, leaves.length - 1);
    const r2 = clamp(Math.max(a.r, f.r), 0, leaves.length - 1);
    const c1 = clamp(Math.min(a.c, f.c), 0, cs.length - 1);
    const c2 = clamp(Math.max(a.c, f.c), 0, cs.length - 1);
    const lines: string[] = [];
    for (let r = r1; r <= r2; r++) {
      const leaf = leaves[r];
      if (!leaf) continue;
      const out: string[] = [];
      for (let c = c1; c <= c2; c++) {
        const col = cs[c];
        if (col) out.push(toStr(getVal(leaf.row, col.key)));
      }
      lines.push(out.join("\t"));
    }
    return lines.join("\n");
  };

  const copySelection = async () => {
    const text = rangeText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard unavailable */
    }
  };

  const selectAllRows = (checked: boolean) => {
    if (!checked) {
      selectedRows(new Set());
      fireSelection();
      return;
    }
    selectedRows(new Set(leafRows().map((l) => l.key)));
    fireSelection();
  };

  const toggleRow = (key: string | number, checked: boolean) => {
    if (select === "single") {
      selectedRows(checked ? new Set([key]) : new Set());
    } else {
      const next = new Set(selectedRows());
      if (checked) next.add(key);
      else next.delete(key);
      selectedRows(next);
    }
    fireSelection();
  };

  const allRowsSelected = () => {
    const leaves = leafRows();
    return (
      leaves.length > 0 && leaves.every((l) => selectedRows().has(l.key))
    );
  };
  const someRowsSelected = () => {
    const sel = selectedRows();
    return sel.size > 0 && !allRowsSelected();
  };

  /* ---- actions --------------------------------------------------------- */

  const toggleSort = (key: string, multi: boolean) => {
    const cur = sorts();
    const idx = cur.findIndex((s) => s.key === key);
    if (!multi) {
      if (cur.length === 1 && idx === 0)
        sorts(cur[0]!.dir === "asc" ? [{ key, dir: "desc" }] : []);
      else sorts([{ key, dir: "asc" }]);
    } else if (idx < 0) {
      sorts([...cur, { key, dir: "asc" }]);
    } else if (cur[idx]!.dir === "asc") {
      const next = [...cur];
      next[idx] = { key, dir: "desc" };
      sorts(next);
    } else {
      sorts(cur.filter((_, i) => i !== idx));
    }
    page(1);
  };

  const setFilter = (
    key: string,
    patch: Partial<DataTableFilter>,
    type: FilterType,
  ) => {
    const next = { ...colFilters() };
    const cur = next[key];
    const value = patch.value ?? cur?.value ?? "";
    const value2 = patch.value2 ?? cur?.value2 ?? "";
    if (value === "" && value2 === "") delete next[key];
    else next[key] = { type, value, value2 };
    colFilters(next);
    page(1);
  };
  const clearFilter = (key: string) => {
    const next = { ...colFilters() };
    delete next[key];
    colFilters(next);
    page(1);
  };
  const clearFilters = () => {
    colFilters({});
    globalQuery("");
    page(1);
  };

  const pinColumn = (key: string, pinned: "left" | "right" | false) => {
    colState(
      colState().map((c) => (c.key === key ? { ...c, pinned } : c)),
    );
  };
  const toggleColumn = (key: string) => {
    colState(
      colState().map((c) =>
        c.key === key ? { ...c, visible: c.visible === false } : c,
      ),
    );
  };
  const moveColumn = (key: string, dir: -1 | 1) => {
    const arr = [...colState()];
    const i = arr.findIndex((c) => c.key === key);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    const [item] = arr.splice(i, 1);
    arr.splice(j, 0, item!);
    colState(arr);
  };
  const autoSizeColumn = (key: string) => {
    const col = allCols().find((c) => c.key === key);
    if (!col) return;
    let max = toStr(typeof col.header === "string" ? col.header : key).length;
    for (const item of sortedRows().slice(0, 300)) {
      const v = toStr(
        col.cell ? col.cell(item.row) : getVal(item.row, key),
      );
      if (v.length > max) max = v.length;
    }
    const w = clamp(max * 8 + 36, col.minWidth ?? 56, 560);
    autofitState(false);
    colState(
      colState().map((c) => (c.key === key ? { ...c, width: w } : c)),
    );
  };
  const startResize = (e: PointerEvent, key: string) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const col = colState().find((c) => c.key === key);
    const startW = col ? widthOf(col) : 140;
    autofitState(false);
    const onMove = (ev: PointerEvent) => {
      const w = Math.max(col?.minWidth ?? 56, startW + (ev.clientX - startX));
      colState(
        colState().map((c) => (c.key === key ? { ...c, width: w } : c)),
      );
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };
  const onColDrop = (targetKey: string) => {
    const src = dragCol();
    dragCol(null);
    if (!src || src === targetKey) return;
    const arr = [...colState()];
    const from = arr.findIndex((c) => c.key === src);
    const to = arr.findIndex((c) => c.key === targetKey);
    if (from < 0 || to < 0) return;
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item!);
    colState(arr);
  };
  const toggleGroup = (path: string) => {
    const next = new Set(collapsed());
    if (next.has(path)) next.delete(path);
    else next.add(path);
    collapsed(next);
  };

  const reset = () => {
    colState(
      initialColumns.map((c) => ({
        ...c,
        visible: c.visible !== false,
        pinned: pinSet.has(c.key) ? ("left" as const) : (c.pinned ?? false),
      })),
    );
    sorts([]);
    colFilters({});
    globalQuery("");
    collapsed(new Set());
    selectedRows(new Set());
    anchor(null);
    focus(null);
    page(1);
    autofitState(autofit);
  };

  const exportCsv = (scope: "all" | "page" | "selection" = "all") => {
    const cs = visibleCols();
    const a = anchor();
    const f = focus();
    let cols = cs;
    let nodes = displayRows().filter(
      (n): n is Extract<RowNode<Row>, { kind: "row" }> => n.kind === "row",
    );
    if (scope === "selection" && a && f) {
      const leaves = leafRows();
      const r1 = clamp(Math.min(a.r, f.r), 0, leaves.length - 1);
      const r2 = clamp(Math.max(a.r, f.r), 0, leaves.length - 1);
      const c1 = clamp(Math.min(a.c, f.c), 0, cs.length - 1);
      const c2 = clamp(Math.max(a.c, f.c), 0, cs.length - 1);
      nodes = leaves
        .slice(r1, r2 + 1)
        .map((l) => l.node)
        .filter(
          (n): n is Extract<RowNode<Row>, { kind: "row" }> => n.kind === "row",
        );
      cols = cs.slice(c1, c2 + 1);
    }
    const header = cols.map((c) =>
      csvEscape(typeof c.header === "string" ? c.header : c.key),
    );
    const lines = nodes.map((n) =>
      cols.map((c) => csvEscape(getVal(n.row, c.key))).join(","),
    );
    download(
      "data-table.csv",
      [header.join(","), ...lines].join("\n"),
      "text/csv;charset=utf-8;",
    );
  };

  const scrollToLeaf = (leafIndex: number) => {
    if (mode !== "virtual" || !viewportEl) return;
    const idx = displayRows().findIndex(
      (n) => n.kind === "row" && n.leafIndex === leafIndex,
    );
    if (idx < 0) return;
    const top = idx * rowH;
    const st = scrollTop();
    const vh = viewportH();
    if (top < st) viewportEl.scrollTop = top;
    else if (top + rowH > st + vh) viewportEl.scrollTop = top + rowH - vh;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!cellSelection) return;
    const t = e.target as HTMLElement | null;
    if (
      t &&
      t !== viewportEl &&
      t.closest("input,select,textarea,button,[contenteditable]")
    )
      return;
    const f = focus();
    const maxR = maxLeaf();
    const maxC = maxCol();
    const pageRows = Math.max(1, Math.floor(viewportH() / rowH) - 1);
    if (!f) {
      if (
        ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Tab"].includes(
          e.key,
        )
      ) {
        e.preventDefault();
        setCell(0, 0, false);
        fireSelection();
      }
      return;
    }
    const meta = e.ctrlKey || e.metaKey;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setCell(f.r + 1, f.c, e.shiftKey);
        break;
      case "ArrowUp":
        e.preventDefault();
        setCell(f.r - 1, f.c, e.shiftKey);
        break;
      case "ArrowLeft":
        e.preventDefault();
        setCell(f.r, f.c - 1, e.shiftKey);
        break;
      case "ArrowRight":
        e.preventDefault();
        setCell(f.r, f.c + 1, e.shiftKey);
        break;
      case "Tab":
        e.preventDefault();
        setCell(f.r, f.c + (e.shiftKey ? -1 : 1), false);
        break;
      case "Home":
        e.preventDefault();
        if (meta) setCell(0, 0, e.shiftKey);
        else setCell(f.r, 0, e.shiftKey);
        break;
      case "End":
        e.preventDefault();
        if (meta) setCell(maxR, maxC, e.shiftKey);
        else setCell(f.r, maxC, e.shiftKey);
        break;
      case "PageDown":
        e.preventDefault();
        setCell(f.r + pageRows, f.c, e.shiftKey);
        break;
      case "PageUp":
        e.preventDefault();
        setCell(f.r - pageRows, f.c, e.shiftKey);
        break;
      case "Escape":
        anchor(null);
        focus(null);
        fireSelection();
        return;
      default:
        if (meta && e.key.toLowerCase() === "c") {
          e.preventDefault();
          void copySelection();
          return;
        }
        if (meta && e.key.toLowerCase() === "a") {
          e.preventDefault();
          anchor({ r: 0, c: 0 });
          focus({ r: maxR, c: maxC });
          fireSelection();
          return;
        }
        return;
    }
    scrollToLeaf(focus()!.r);
    fireSelection();
  };

  /* ---- context menu ---------------------------------------------------- */

  const menuItems = (): MenuEntry[] => {
    const c = ctx();
    if (!c)
      return [
        { label: "Copy selection", onSelect: () => void copySelection() },
        { label: "Export CSV", onSelect: () => exportCsv("all") },
      ];
    if (c.kind === "header") {
      const key = c.colKey;
      const col = allCols().find((x) => x.key === key);
      const items: MenuEntry[] = [
        {
          label: "Sort ascending",
          onSelect: () => {
            sorts([{ key, dir: "asc" }]);
            page(1);
          },
        },
        {
          label: "Sort descending",
          onSelect: () => {
            sorts([{ key, dir: "desc" }]);
            page(1);
          },
        },
        {
          label: "Clear sort",
          onSelect: () => sorts(sorts().filter((s) => s.key !== key)),
        },
        "-",
        {
          label: "Pin left",
          checked: col?.pinned === "left",
          onSelect: () => pinColumn(key, "left"),
        },
        {
          label: "Pin right",
          checked: col?.pinned === "right",
          onSelect: () => pinColumn(key, "right"),
        },
        { label: "Unpin", onSelect: () => pinColumn(key, false) },
        "-",
        { label: "Auto size", onSelect: () => autoSizeColumn(key) },
        { label: "Hide column", onSelect: () => toggleColumn(key) },
        { label: "Move left", onSelect: () => moveColumn(key, -1) },
        { label: "Move right", onSelect: () => moveColumn(key, 1) },
      ];
      const hidden = allCols().filter((x) => x.visible === false);
      if (hidden.length) {
        items.push("-", {
          label: "Show columns",
          children: hidden.map((hc) => ({
            label: toStr(hc.header ?? hc.key),
            onSelect: () => toggleColumn(hc.key),
          })),
        });
      }
      items.push(
        "-",
        { label: "Clear filters", onSelect: clearFilters },
        { label: "Export CSV", onSelect: () => exportCsv("all") },
      );
      return items;
    }
    const items: MenuEntry[] = [
      { label: "Copy", shortcut: "Ctrl+C", onSelect: () => void copySelection() },
      { label: "Export CSV", onSelect: () => exportCsv("all") },
      { label: "Export selection", onSelect: () => exportCsv("selection") },
    ];
    const leaf = leafRows()[c.leafIndex];
    if (leaf && onRowAction) {
      items.push("-", {
        label: "Row action…",
        onSelect: () => onRowAction(leaf.row),
      });
    }
    return items;
  };

  /* ---- header ---------------------------------------------------------- */

  const headerCell = (col: DataTableColumn<Row>, ci: number) => {
    const sortIdx = () => sorts().findIndex((s) => s.key === col.key);
    const sortMark = () => {
      const i = sortIdx();
      if (i < 0) return col.sortable ? "↕" : "";
      const s = sorts()[i]!;
      const arrow = s.dir === "asc" ? "↑" : "↓";
      return sorts().length > 1 ? `${arrow}${i + 1}` : arrow;
    };
    const ft = getFilter(col);
    const isFiltered = () => !!colFilters()[col.key];

    const trigger = h(
      "button",
      {
        type: "button",
        class: () => cn("sp-dt-filter-btn", isFiltered() && "is-active"),
        title: "Filter",
        "aria-label": `Filter ${toStr(col.header ?? col.key)}`,
        onclick: (e: MouseEvent) => e.stopPropagation(),
        onpointerdown: (e: Event) => e.stopPropagation(),
        ondblclick: (e: Event) => e.stopPropagation(),
      },
      FUNNEL(),
    );

    return h(
      "th",
      {
        class: () =>
          cn(
            "sp-dt-th",
            col.pinned && "sp-dt-pinned",
            sortIdx() >= 0 && "is-sorted",
          ),
        style: () => headStyle(col, ci),
        scope: "col",
        "aria-sort": () => {
          const i = sortIdx();
          if (i < 0) return undefined;
          return sorts()[i]!.dir === "asc" ? "ascending" : "descending";
        },
        draggable: "true",
        ondragstart: (e: DragEvent) => {
          if ((e.target as HTMLElement)?.closest?.("button, .sp-dt-resize")) {
            e.preventDefault();
            return;
          }
          dragCol(col.key);
          e.dataTransfer?.setData("text/plain", col.key);
        },
        ondragover: (e: DragEvent) => e.preventDefault(),
        ondrop: (e: DragEvent) => {
          e.preventDefault();
          onColDrop(col.key);
        },
        oncontextmenu: () =>
          ctx({ kind: "header", colKey: col.key, colIndex: ci }),
        onclick: (e: MouseEvent) => {
          if (
            (e.target as HTMLElement)?.closest?.(
              ".sp-dt-filter-btn, .sp-dt-resize",
            )
          )
            return;
          if (col.sortable) toggleSort(col.key, e.shiftKey);
        },
        ondblclick: (e: MouseEvent) => {
          if ((e.target as HTMLElement)?.closest?.(".sp-dt-filter-btn"))
            return;
          autoSizeColumn(col.key);
        },
      },
      h("div", { class: "sp-dt-th-inner" }, [
        h(
          "span",
          {
            class: "sp-dt-th-label",
            title: typeof col.header === "string" ? col.header : col.key,
          },
          col.header as any,
        ),
        col.sortable
          ? h(
              "span",
              {
                class: () =>
                  cn("sp-dt-sort", sortIdx() >= 0 && "is-active"),
              },
              () => sortMark(),
            )
          : null,
        ft
          ? Popover({
              trigger,
              content: filterPanel(col, ft),
              side: "bottom",
              align: "end",
              class: "sp-dt-filter-pop",
            })
          : null,
        h("span", {
          class: "sp-dt-resize",
          title: "Drag to resize",
          onpointerdown: (e: PointerEvent) => startResize(e, col.key),
          onclick: (e: MouseEvent) => e.stopPropagation(),
          ondblclick: (e: MouseEvent) => {
            e.stopPropagation();
            autoSizeColumn(col.key);
          },
        }),
      ]),
    );
  };

  const filterPanel = (col: DataTableColumn<Row>, ft: FilterType): Element => {
    const key = col.key;
    const cur = () => colFilters()[key];
    const controls: Child[] = [];
    if (ft === "select") {
      const opts = getFilterOptions(col);
      controls.push(
        Select({
          items: [{ value: "", label: "All" }, ...opts],
          value: () => cur()?.value ?? "",
          onValueChange: (v: string) =>
            setFilter(key, { value: v }, "select"),
          placeholder: "All",
          class: "sp-dt-filter-control",
        } as any),
      );
    } else if (ft === "number") {
      controls.push(
        h("div", { class: "sp-dt-filter-row" }, [
          h("label", { class: "sp-dt-filter-field" }, [
            h("span", { class: "sp-dt-filter-label" }, "Min"),
            Input({
              class: "sp-dt-filter-control",
              type: "number",
              placeholder: "Min",
              value: () => cur()?.value ?? "",
              oninput: (e: Event) =>
                setFilter(
                  key,
                  { value: (e.target as HTMLInputElement).value },
                  "number",
                ),
            } as any),
          ]),
          h("label", { class: "sp-dt-filter-field" }, [
            h("span", { class: "sp-dt-filter-label" }, "Max"),
            Input({
              class: "sp-dt-filter-control",
              type: "number",
              placeholder: "Max",
              value: () => cur()?.value2 ?? "",
              oninput: (e: Event) =>
                setFilter(
                  key,
                  { value2: (e.target as HTMLInputElement).value },
                  "number",
                ),
            } as any),
          ]),
        ]),
      );
    } else if (ft === "date") {
      controls.push(
        h("label", { class: "sp-dt-filter-field" }, [
          h("span", { class: "sp-dt-filter-label" }, "From"),
          DatePicker({
            class: "sp-dt-filter-control",
            placeholder: "From",
            value: () => parseIso(cur()?.value),
            onValueChange: (d: Date) =>
              setFilter(key, { value: isoDate(d) }, "date"),
          } as any),
        ]),
        h("label", { class: "sp-dt-filter-field" }, [
          h("span", { class: "sp-dt-filter-label" }, "To"),
          DatePicker({
            class: "sp-dt-filter-control",
            placeholder: "To",
            value: () => parseIso(cur()?.value2),
            onValueChange: (d: Date) =>
              setFilter(key, { value2: isoDate(d) }, "date"),
          } as any),
        ]),
      );
    } else {
      controls.push(
        Input({
          class: "sp-dt-filter-control",
          type: "text",
          placeholder: "Contains…",
          value: () => cur()?.value ?? "",
          oninput: (e: Event) =>
            setFilter(
              key,
              { value: (e.target as HTMLInputElement).value },
              "text",
            ),
        } as any),
      );
    }
    controls.push(
      h(
        "div",
        { class: "sp-dt-filter-actions" },
        Button(
          {
            size: "sm",
            variant: "ghost",
            onclick: () => clearFilter(key),
          },
          "Clear",
        ),
      ),
    );
    return h("div", { class: "sp-dt-filter-panel" }, [
      h(
        "div",
        { class: "sp-dt-filter-title" },
        typeof col.header === "string" ? col.header : col.key,
      ),
      ...controls,
    ]);
  };

  /* ---- body ------------------------------------------------------------ */

  const cellContent = (col: DataTableColumn<Row>, row: Row): Child =>
    (col.cell ? col.cell(row) : (getVal(row, col.key) as any)) ?? "";

  const bodyRows = () => {
    const w = windowed();
    const cs = visibleCols();
    const out: Child[] = [];
    const colCount = cs.length + (select ? 1 : 0);

    if (mode === "virtual" && w.top > 0) {
      out.push(
        h(
          "tr",
          { class: "sp-dt-spacer", "aria-hidden": "true" },
          h("td", {
            colspan: String(colCount),
            style: `height:${w.top}px;padding:0;border:0;`,
          }),
        ),
      );
    }

    w.items.forEach((node) => {
      if (node.kind === "group") {
        out.push(
          h(
            "tr",
            {
              class: "sp-dt-group-row",
              onclick: () => toggleGroup(node.path),
            },
            h(
              "td",
              {
                colspan: String(colCount),
                class: "sp-dt-group-cell",
              },
              h(
                "div",
                {
                  class: "sp-dt-group-inner",
                  style: `padding-left:${12 + node.level * 20}px;`,
                },
                [
                  h(
                    "span",
                    { class: "sp-dt-caret" },
                    collapsed().has(node.path) ? "▸" : "▾",
                  ),
                  h(
                    "span",
                    { class: "sp-dt-group-label" },
                    toStr(node.value) || "(empty)",
                  ),
                  h(
                    "span",
                    { class: "sp-dt-group-count" },
                    `(${node.count})`,
                  ),
                ],
              ),
            ),
          ),
        );
        return;
      }

      const leafIndex = node.leafIndex;
      const row = node.row;
      const rowId = keyOf(row, node.rowIndex);
      const rowSelected = () => selectedRows().has(rowId);
      const cells: Child[] = [];

      if (select) {
        cells.push(
          h(
            "td",
            { class: "sp-dt-td sp-dt-lead", style: leadBodyStyle },
            Checkbox({
              checked: rowSelected,
              onCheckedChange: (v: boolean) => toggleRow(rowId, v),
              "aria-label": "Select row",
            } as any),
          ),
        );
      }

      cs.forEach((col, ci) => {
        const selected = () => cellSelection && isCellSelected(leafIndex, ci);
        cells.push(
          h(
            "td",
            {
              class: () =>
                cn(
                  "sp-dt-td",
                  col.align && `sp-table--${col.align}`,
                  col.pinned && "sp-dt-pinned",
                  selected() && "is-cell-selected",
                  focus()?.r === leafIndex &&
                    focus()?.c === ci &&
                    "is-focused-cell",
                ),
              style: () => bodyStyle(col, ci),
              "aria-selected": () => (selected() ? "true" : undefined),
              onmousedown: (e: MouseEvent) => {
                if (!cellSelection || e.button !== 0) return;
                e.preventDefault();
                viewportEl?.focus({ preventScroll: true });
                if (e.shiftKey && anchor())
                  focus({ r: leafIndex, c: ci });
                else {
                  anchor({ r: leafIndex, c: ci });
                  focus({ r: leafIndex, c: ci });
                }
                dragging(true);
                fireSelection();
              },
              onmouseenter: () => {
                if (cellSelection && dragging())
                  focus({ r: leafIndex, c: ci });
              },
              oncontextmenu: () => {
                if (!selected()) {
                  anchor({ r: leafIndex, c: ci });
                  focus({ r: leafIndex, c: ci });
                  fireSelection();
                }
                ctx({
                  kind: "cell",
                  colKey: col.key,
                  leafIndex,
                  colIndex: ci,
                });
              },
            },
            cellContent(col, row),
          ),
        );
      });

      out.push(
        h(
          "tr",
          {
            class: () =>
              cn("sp-dt-row", rowSelected() && "is-row-selected"),
            "aria-selected": () => (rowSelected() ? "true" : undefined),
            "data-leaf-index": String(leafIndex),
          },
          cells,
        ),
      );
    });

    if (mode === "virtual" && w.bottom > 0) {
      out.push(
        h(
          "tr",
          { class: "sp-dt-spacer", "aria-hidden": "true" },
          h("td", {
            colspan: String(colCount),
            style: `height:${w.bottom}px;padding:0;border:0;`,
          }),
        ),
      );
    }

    if (w.items.length === 0) {
      out.push(
        h(
          "tr",
          {},
          h(
            "td",
            {
              class: "sp-table-empty sp-dt-empty",
              colspan: String(Math.max(1, colCount)),
            },
            isLoading() ? "Loading…" : (empty as any),
          ),
        ),
      );
    }
    return out;
  };

  /* ---- header / footer rows ------------------------------------------- */

  const headerRow = () => {
    const out: Child[] = [];
    if (select) {
      out.push(
        h(
          "th",
          {
            class: "sp-dt-th sp-dt-lead",
            style: leadHeadStyle,
            scope: "col",
          },
          select === "multiple"
            ? Checkbox({
                checked: allRowsSelected,
                indeterminate: someRowsSelected,
                onCheckedChange: (v: boolean) => selectAllRows(v),
                "aria-label": "Select all rows",
              } as any)
            : null,
        ),
      );
    }
    visibleCols().forEach((col, ci) => out.push(headerCell(col, ci)));
    return out;
  };

  const footerRow = () => {
    const cs = visibleCols();
    const shown = sortedRows().map((d) => d.row);
    const out: Child[] = [];
    if (select)
      out.push(
        h("th", {
          class: "sp-dt-foot sp-dt-lead",
          style: leadFootStyle,
        }),
      );
    cs.forEach((col, ci) => {
      const content =
        typeof col.footer === "function" ? col.footer(shown) : col.footer;
      out.push(
        h(
          "th",
          {
            class: () =>
              cn(
                "sp-dt-foot",
                col.pinned && "sp-dt-pinned",
                col.align && `sp-table--${col.align}`,
              ),
            style: () => footStyle(col, ci),
          },
          (content ?? "") as any,
        ),
      );
    });
    return out;
  };

  /* ---- chrome ---------------------------------------------------------- */

  const toolbar = h("div", { class: "sp-dt-toolbar" }, [
    h("div", { class: "sp-dt-toolbar-left" }, [
      Input({
        class: "sp-dt-global-filter",
        type: "text",
        placeholder: filterPlaceholder,
        value: () => globalQuery(),
        oninput: (e: Event) => {
          globalQuery((e.target as HTMLInputElement).value);
          page(1);
        },
      } as any),
      h("span", { class: "sp-dt-count" }, () => {
        const shown = sortedRows().length;
        return shown === rows.length
          ? `${rows.length} rows`
          : `${shown} / ${rows.length} rows`;
      }),
    ]),
    h("div", { class: "sp-dt-toolbar-right" }, [
      Button(
        { size: "sm", variant: "outline", onclick: reset },
        "Reset",
      ),
      Button(
        { size: "sm", variant: "outline", onclick: () => exportCsv("all") },
        "Export CSV",
      ),
    ]),
  ]);

  const table = h(
    "table",
    {
      class: () => cn("sp-table sp-dt-table", `sp-dt--${size}`),
      style: () => `width:${tableWidth()}px;`,
    },
    [
      h("thead", {}, h("tr", {}, () => headerRow())),
      h("tbody", {}, () => bodyRows()),
      () =>
        visibleCols().some((c) => c.footer != null)
          ? h("tfoot", {}, h("tr", {}, () => footerRow()))
          : null,
    ],
  );

  const viewport = h(
    "div",
    {
      class: cn(
        "sp-dt-viewport",
        mode === "virtual" && "sp-dt-viewport--virtual",
      ),
      style:
        mode === "virtual"
          ? `height:${typeof height === "number" ? `${height}px` : height};`
          : undefined,
      tabindex: cellSelection ? "0" : undefined,
      role: "grid",
      "aria-rowcount": () => String(leafCount()),
      "aria-colcount": () => String(visibleCols().length),
      "aria-multiselectable": () => (cellSelection ? "true" : undefined),
      onscroll: (e: Event) => {
        scrollTop((e.currentTarget as HTMLElement).scrollTop);
      },
      onkeydown: onKeyDown,
    },
    table,
  ) as HTMLElement;
  viewportEl = viewport;

  const footerBar = h("div", { class: "sp-dt-footer" }, [
    h("span", { class: "sp-dt-footer-left" }, () => {
      const parts: string[] = [];
      const sel = selectedRows().size;
      if (sel) parts.push(`${sel} selected`);
      const a = anchor();
      const f = focus();
      if (a && f) {
        const rN = Math.abs(a.r - f.r) + 1;
        const cN = Math.abs(a.c - f.c) + 1;
        parts.push(`Range ${rN}×${cN}`);
      }
      parts.push(`${leafCount()} rows`);
      return parts.join(" · ");
    }),
    mode === "pagination"
      ? h("div", { class: "sp-dt-footer-right" }, () =>
          Pagination({
            page: () => page(),
            pageCount: () => totalPages(),
            onPageChange: (p: number) => page(p),
          }),
        )
      : null,
  ]);

  const shell = h("div", { class: "sp-dt-shell" }, [
    ContextMenu({
      target: viewport,
      items: () => menuItems(),
    }),
  ]);

  const root = h(
    "div",
    { ...rest, class: mergeClass("sp-data-table sp-dt", cls) },
    [toolbar, shell, footerBar],
  ) as HTMLElement;

  if (typeof window !== "undefined") {
    const onUp = () => {
      if (!dragging()) return;
      dragging(false);
      fireSelection();
    };
    window.addEventListener("mouseup", onUp);
    const cleanups = ((root as unknown as { _cln?: (() => void)[] })._cln ??=
      []);
    cleanups.push(() => window.removeEventListener("mouseup", onUp));
  }

  queueMicrotask(() => {
    if (!viewportEl) return;
    viewportW(viewportEl.clientWidth);
    viewportH(
      viewportEl.clientHeight ||
        (typeof height === "number" ? height : 420),
    );
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if (!viewportEl) return;
        viewportW(viewportEl.clientWidth);
        viewportH(
          viewportEl.clientHeight ||
            (typeof height === "number" ? height : 420),
        );
      });
      ro.observe(viewportEl);
      const cleanups = ((root as unknown as { _cln?: (() => void)[] })._cln ??=
        []);
      cleanups.push(() => ro.disconnect());
    }
  });

  return root;
}

export const DataGrid = DataTable;
