import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { Pagination } from "./pagination.ts";

export type DataTableSize = "sm" | "default" | "lg";
export type DataTableMode = "virtual" | "pagination";
export type SortDir = "asc" | "desc";
export type FilterType = "text" | "number" | "date" | "select";

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: Child;
  cell?: (row: Row) => Child;
  align?: "left" | "center" | "right";
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  sortValue?: (row: Row) => unknown;
  filter?: FilterType | { type: FilterType; options?: { value: string; label: string }[] };
  filterOptions?: { value: string; label: string }[];
  visible?: boolean;
  pinned?: "left" | "right" | false;
  editable?: boolean | ((row: Row) => boolean);
  editor?: "text" | "number" | "date" | "select";
  editorOptions?: { value: string; label: string }[];
  class?: string;
}

export interface DataTableSort { key: string; dir: SortDir; }
export interface DataTableFilter { type: FilterType; value: string; value2?: string; }

export interface DataTableProps<Row = Record<string, unknown>> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  rowKey?: (row: Row, index: number) => string | number;
  size?: DataTableSize;
  mode?: DataTableMode;
  pageSize?: number;
  filterKey?: string;
  filterPlaceholder?: string;
  groupBy?: string[];
  selection?: "none" | "row" | "multiple" | "multiple-row" | "cell" | "cell-range";
  stickyHeader?: boolean;
  virtualize?: boolean;
  empty?: Child;
  loading?: boolean | (() => boolean);
  height?: number | string;
  rowHeight?: number;
  onRowAction?: (row: Row) => void;
  onSelectionChange?: (rows: Row[]) => void;
  onCellEdit?: (row: Row, key: string, value: unknown) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

type RowNode<Row> =
  | { kind: "group"; key: string; level: number; value: unknown; count: number; depthPath: string }
  | { kind: "row"; row: Row; rowIndex: number; level: number; leafIndex: number };

const ROW_H: Record<DataTableSize, number> = { sm: 34, default: 40, lg: 48 };
const getVal = (row: unknown, key: string): unknown => (row as Record<string, unknown>)?.[key];
const toStr = (v: unknown): string => (v == null ? "" : String(v));
const cmp = (a: unknown, b: unknown): number => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const na = Number(a), nb = Number(b);
  if (a !== "" && b !== "" && !Number.isNaN(na) && !Number.isNaN(nb) && typeof a !== "boolean" && typeof b !== "boolean") return na - nb;
  return toStr(a).localeCompare(toStr(b), undefined, { numeric: true, sensitivity: "base" });
};
const csvEscape = (v: unknown): string => { const s = toStr(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const download = (name: string, content: string, type: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
};
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function DataTable<Row = Record<string, unknown>>(props: DataTableProps<Row>): Element {
  const {
    columns: initialColumns, rows, rowKey, size = "default", mode: modeProp, pageSize = 0,
    filterKey, filterPlaceholder = "Filter…", groupBy = [], selection = "none",
    stickyHeader = true, virtualize, empty = "No results.", loading, height, rowHeight,
    onRowAction, onSelectionChange, onCellEdit, class: cls, ...rest
  } = props;

  const mode: DataTableMode = modeProp ?? (virtualize ? "virtual" : pageSize > 0 ? "pagination" : "virtual");
  const selMode = (selection as string) === "multiple-row" ? "multiple" : (selection as string) === "cell-range" ? "cell" : (selection as "none" | "row" | "multiple" | "cell");
  const rowH = rowHeight ?? ROW_H[size] ?? ROW_H.default;
  const overscan = 6;

  const colState = signal(initialColumns.map((c, i) => ({ ...c, visible: c.visible !== false, _i: i })));
  const visibleCols = () => {
    const all = colState();
    const left = all.filter((c) => c.visible !== false && c.pinned === "left");
    const mid = all.filter((c) => c.visible !== false && !c.pinned);
    const right = all.filter((c) => c.visible !== false && c.pinned === "right");
    return [...left, ...mid, ...right];
  };
  const allCols = () => colState();

  const globalQuery = signal("");
  const colFilters = signal<Record<string, DataTableFilter>>({});
  const sorts = signal<DataTableSort[]>([]);
  const expanded = signal<Set<string>>(new Set());
  const groupsInit = signal(false);
  const page = signal(1);
  const scrollTop = signal(0);
  const viewportH = signal(typeof height === "number" ? height : 420);
  const selectedRows = signal<Set<string | number>>(new Set());
  const anchor = signal<{ r: number; c: number } | null>(null);
  const focus = signal<{ r: number; c: number } | null>(null);
  const dragging = signal(false);
  const editing = signal<{ r: number; c: number; value: string } | null>(null);
  const ctx = signal<{ kind: "header" | "cell"; colKey?: string; rowIndex?: number; colIndex?: number } | null>(null);
  const ctxPos = signal<{ x: number; y: number } | null>(null);
  const dragCol = signal<string | null>(null);
  let bodyEl: HTMLDivElement | null = null;

  const isLoading = () => typeof loading === "function" ? loading() : !!loading;
  const keyOf = (row: Row, index: number): string | number => rowKey ? rowKey(row, index) : index;
  const getFilter = (c: DataTableColumn<Row>): FilterType | null => !c.filter ? null : typeof c.filter === "string" ? c.filter : c.filter.type;
  const getFilterOptions = (c: DataTableColumn<Row>) => (typeof c.filter === "object" && c.filter.options) ? c.filter.options : (c.filterOptions ?? []);

  const filtered = (): Row[] => {
    const gq = globalQuery().trim().toLowerCase();
    const f = colFilters();
    const colsAll = allCols();
    if (!gq && Object.keys(f).length === 0) return rows;
    return rows.filter((row) => {
      if (gq) {
        if (filterKey) { if (!toStr(getVal(row, filterKey)).toLowerCase().includes(gq)) return false; }
        else if (!colsAll.some((c) => c.visible !== false && toStr(getVal(row, c.key)).toLowerCase().includes(gq))) return false;
      }
      for (const col of colsAll) {
        const ff = f[col.key];
        if (!ff || (ff.value === "" && !ff.value2)) continue;
        const raw = getVal(row, col.key);
        const sv = toStr(raw).toLowerCase();
        if (ff.type === "text" || ff.type === "select") {
          if (ff.value && !sv.includes(ff.value.toLowerCase())) return false;
        } else if (ff.type === "number") {
          const n = Number(raw);
          const min = ff.value !== "" ? Number(ff.value) : null;
          const max = ff.value2 ? Number(ff.value2) : null;
          if (min !== null && !Number.isNaN(min) && !(n >= min)) return false;
          if (max !== null && !Number.isNaN(max) && !(n <= max)) return false;
        } else if (ff.type === "date") {
          const dv = toStr(raw);
          if (ff.value && dv < ff.value) return false;
          if (ff.value2 && dv > ff.value2) return false;
        }
      }
      return true;
    });
  };

  const sortedRows = (): Row[] => {
    const s = sorts();
    const list = filtered();
    if (!s.length) return list;
    const decorated = list.map((row, i) => ({ row, i }));
    const colsAll = allCols();
    decorated.sort((a, b) => {
      for (const { key, dir } of s) {
        const col = colsAll.find((c) => c.key === key);
        const av = col?.sortValue ? col.sortValue(a.row) : getVal(a.row, key);
        const bv = col?.sortValue ? col.sortValue(b.row) : getVal(b.row, key);
        const r = cmp(av, bv);
        if (r !== 0) return dir === "asc" ? r : -r;
      }
      return a.i - b.i;
    });
    return decorated.map((d) => d.row);
  };

  const grouped = (): RowNode<Row>[] => {
    const src = sortedRows();
    const keys = groupBy.filter(Boolean);
    if (!keys.length) return src.map((row, rowIndex) => ({ kind: "row", row, rowIndex, level: 0, leafIndex: rowIndex }));
    if (!groupsInit()) {
      const ex = new Set<string>();
      const walk = (items: Row[], level: number, path: string) => {
        if (level >= keys.length) return;
        const k = keys[level]!;
        const map = new Map<string, Row[]>();
        for (const row of items) { const val = toStr(getVal(row, k)); if (!map.has(val)) map.set(val, []); map.get(val)!.push(row); }
        for (const [val, children] of map) { const depthPath = path ? path + "|" + k + "=" + val : k + "=" + val; ex.add(depthPath); walk(children, level + 1, depthPath); }
      };
      walk(src, 0, ""); expanded(ex); groupsInit(true);
    }
    const ex = expanded();
    const out: RowNode<Row>[] = [];
    let leaf = 0;
    const build = (items: Row[], level: number, path: string) => {
      if (level >= keys.length) { for (let i = 0; i < items.length; i++) { out.push({ kind: "row", row: items[i]!, rowIndex: leaf, level, leafIndex: leaf }); leaf++; } return; }
      const k = keys[level]!;
      const map = new Map<string, Row[]>();
      for (const row of items) { const val = toStr(getVal(row, k)); if (!map.has(val)) map.set(val, []); map.get(val)!.push(row); }
      for (const [val, children] of map) {
        const depthPath = path ? path + "|" + k + "=" + val : k + "=" + val;
        out.push({ kind: "group", key: k, level, value: val, count: children.length, depthPath });
        if (ex.has(depthPath)) build(children, level + 1, depthPath);
      }
    };
    build(src, 0, "");
    return out;
  };

  const view = (): RowNode<Row>[] => grouped();
  const leafCount = (): number => { let n = 0; for (const node of view()) if (node.kind === "row") n++; return n; };
  const pagedView = (): RowNode<Row>[] => {
    const v = view();
    if (mode !== "pagination" || pageSize <= 0) return v;
    const p = clamp(page(), 1, Math.max(1, Math.ceil(leafCount() / pageSize)));
    const startLeaf = (p - 1) * pageSize;
    const endLeaf = startLeaf + pageSize;
    const out: RowNode<Row>[] = [];
    let leaf = 0;
    const groupStack: RowNode<Row>[] = [];
    for (const node of v) {
      if (node.kind === "group") { groupStack[node.level] = node; groupStack.length = node.level + 1; continue; }
      const inRange = leaf >= startLeaf && leaf < endLeaf;
      if (inRange) {
        for (let l = 0; l < node.level; l++) { const g = groupStack[l]; if (g && !out.includes(g)) out.push(g); }
        out.push(node);
      }
      leaf++;
      if (leaf >= endLeaf) break;
    }
    return out;
  };
  const totalPages = (): number => mode !== "pagination" || pageSize <= 0 ? 1 : Math.max(1, Math.ceil(leafCount() / pageSize));
  const displayRows = (): RowNode<Row>[] => mode === "pagination" ? pagedView() : view();
  const windowed = () => {
    const v = displayRows();
    const total = v.length;
    if (mode !== "virtual") return { items: v, top: 0, bottom: 0, total, start: 0 };
    const st = scrollTop();
    const vh = viewportH();
    let start = Math.floor(st / rowH) - overscan;
    let end = Math.ceil((st + vh) / rowH) + overscan;
    if (start < 0) start = 0;
    if (end > total) end = total;
    return { items: v.slice(start, end), top: start * rowH, bottom: Math.max(0, (total - end) * rowH), total, start };
  };
  const rowAt = (visualIndex: number): RowNode<Row> | undefined => displayRows()[visualIndex];

  const isCellSelected = (ri: number, ci: number): boolean => {
    const a = anchor(); const f = focus();
    if (!a || !f) return false;
    const r1 = Math.min(a.r, f.r), r2 = Math.max(a.r, f.r);
    const c1 = Math.min(a.c, f.c), c2 = Math.max(a.c, f.c);
    return ri >= r1 && ri <= r2 && ci >= c1 && ci <= c2;
  };
  const setCell = (r: number, c: number, extend = false) => {
    const v = displayRows(); const cs = visibleCols();
    const rr = clamp(r, 0, Math.max(0, v.length - 1));
    const cc = clamp(c, 0, Math.max(0, cs.length - 1));
    focus({ r: rr, c: cc });
    if (!extend || !anchor()) anchor({ r: rr, c: cc });
  };

  const toggleSort = (key: string, multi: boolean) => {
    const cur = sorts();
    const idx = cur.findIndex((s) => s.key === key);
    if (!multi) {
      if (idx === 0 && cur.length === 1) sorts(cur[0]!.dir === "asc" ? [{ key, dir: "desc" }] : []);
      else sorts([{ key, dir: "asc" }]);
    } else {
      if (idx >= 0) {
        const next = [...cur];
        if (next[idx]!.dir === "asc") next[idx] = { key, dir: "desc" };
        else next.splice(idx, 1);
        sorts(next);
      } else sorts([...cur, { key, dir: "asc" }]);
    }
    page(1);
  };
  const setFilter = (key: string, patch: Partial<DataTableFilter> | null, type: FilterType) => {
    const next = { ...colFilters() };
    const merged = { type, value: patch?.value ?? next[key]?.value ?? "", value2: patch?.value2 ?? next[key]?.value2 ?? "" };
    if (!patch || (merged.value === "" && !merged.value2)) delete next[key]; else next[key] = merged;
    colFilters(next); page(1);
  };
  const clearFilters = () => { colFilters({}); globalQuery(""); page(1); };

  const exportCsv = (onlySelection = false) => {
    const cs = visibleCols();
    const v = displayRows();
    const a = anchor(); const f = focus();
    let rowNodes = v.filter((n): n is RowNode<Row> & { kind: "row" } => n.kind === "row");
    let colList = cs;
    if (onlySelection && a && f && selMode === "cell") {
      const r1 = Math.min(a.r, f.r), r2 = Math.max(a.r, f.r);
      const c1 = Math.min(a.c, f.c), c2 = Math.max(a.c, f.c);
      rowNodes = v.slice(r1, r2 + 1).filter((n): n is RowNode<Row> & { kind: "row" } => n.kind === "row");
      colList = cs.slice(c1, c2 + 1);
    }
    const header = colList.map((c) => csvEscape(typeof c.header === "string" ? c.header : c.key));
    const lines = rowNodes.map((n) => colList.map((c) => csvEscape(c.cell ? toStr(c.cell(n.row)) : getVal(n.row, c.key))).join(","));
    download("export.csv", [header.join(","), ...lines].join("\n"), "text/csv;charset=utf-8;");
  };
  const copySelection = async () => {
    const cs = visibleCols(); const v = displayRows();
    const a = anchor(); const f = focus();
    if (!a || !f) return;
    const r1 = Math.min(a.r, f.r), r2 = Math.max(a.r, f.r);
    const c1 = Math.min(a.c, f.c), c2 = Math.max(a.c, f.c);
    const lines: string[] = [];
    for (let r = r1; r <= r2; r++) {
      const node = v[r];
      if (!node || node.kind !== "row") continue;
      const cells: string[] = [];
      for (let c = c1; c <= c2; c++) {
        const col = cs[c]; if (!col) continue;
        cells.push(toStr(col.cell ? col.cell(node.row) : getVal(node.row, col.key)));
      }
      lines.push(cells.join("\t"));
    }
    try { await navigator.clipboard.writeText(lines.join("\n")); } catch {}
  };

  const toggleGroup = (depthPath: string) => { const next = new Set(expanded()); if (next.has(depthPath)) next.delete(depthPath); else next.add(depthPath); expanded(next); };
  const toggleColumn = (key: string) => { colState(colState().map((c) => c.key === key ? { ...c, visible: c.visible === false } : c)); };
  const pinColumn = (key: string, pinned: "left" | "right" | false) => { colState(colState().map((c) => c.key === key ? { ...c, pinned } : c)); };
  const moveColumn = (key: string, dir: -1 | 1) => {
    const arr = [...colState()]; const i = arr.findIndex((c) => c.key === key); const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return; const [item] = arr.splice(i, 1); arr.splice(j, 0, item!); colState(arr);
  };
  const autoSizeColumn = (key: string) => {
    const col = allCols().find((c) => c.key === key); if (!col) return;
    const headerLen = toStr(col.header).length; let max = headerLen;
    for (const row of sortedRows().slice(0, 200)) { const v = toStr(col.cell ? col.cell(row) : getVal(row, key)); if (v.length > max) max = v.length; }
    const w = clamp(max * 8 + 32, col.minWidth ?? 60, 560);
    colState(colState().map((c) => c.key === key ? { ...c, width: w } : c));
  };
  const startResize = (e: PointerEvent, key: string) => {
    e.preventDefault(); e.stopPropagation();
    const startX = e.clientX;
    const col = colState().find((c) => c.key === key);
    const startW = col?.width ?? 140;
    const onMove = (ev: PointerEvent) => { const w = Math.max(col?.minWidth ?? 60, startW + (ev.clientX - startX)); colState(colState().map((c) => c.key === key ? { ...c, width: w } : c)); };
    const onUp = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
  };
  const onColDragStart = (key: string) => dragCol(key);
  const onColDrop = (targetKey: string) => {
    const src = dragCol(); dragCol(null); if (!src || src === targetKey) return;
    const arr = [...colState()]; const from = arr.findIndex((c) => c.key === src); const to = arr.findIndex((c) => c.key === targetKey);
    if (from < 0 || to < 0) return; const [item] = arr.splice(from, 1); arr.splice(to, 0, item!); colState(arr);
  };
  const leftOffsets = (): number[] => { const cs = visibleCols(); const out: number[] = []; let left = 0; for (let i = 0; i < cs.length; i++) { out.push(left); left += cs[i]!.width ?? 140; } return out; };
  const rightOffsets = (): number[] => { const cs = visibleCols(); const out = new Array(cs.length).fill(0); let right = 0; for (let i = cs.length - 1; i >= 0; i--) { out[i] = right; right += cs[i]!.width ?? 140; } return out; };
  const totalWidth = () => visibleCols().reduce((s, c) => s + (c.width ?? 140), 0);

  const selectAllRows = (checked: boolean) => {
    if (!checked) { selectedRows(new Set()); onSelectionChange?.([]); return; }
    const next = new Set<string | number>(); const src = sortedRows();
    src.forEach((row, i) => next.add(keyOf(row, i)));
    selectedRows(next); onSelectionChange?.([...src]);
  };
  const allSelected = () => { const src = sortedRows(); return src.length > 0 && src.every((row, i) => selectedRows().has(keyOf(row, i))); };

  const commitEdit = (moveDir: 0 | 1 | -1 = 0) => {
    const ed = editing(); if (!ed) return;
    const node = rowAt(ed.r);
    if (node && node.kind === "row") {
      const col = visibleCols()[ed.c];
      if (col) {
        const raw = ed.value;
        const parsed = col.editor === "number" ? (raw === "" ? null : Number(raw)) : raw;
        if (onCellEdit) onCellEdit(node.row, col.key, parsed);
        else (node.row as any)[col.key] = parsed;
      }
    }
    editing(null);
    if (moveDir !== 0) setCell(ed.r + moveDir, ed.c);
  };
  const startEdit = (r: number, c: number) => {
    const node = rowAt(r); const col = visibleCols()[c];
    if (!node || node.kind !== "row" || !col) return;
    const editable = typeof col.editable === "function" ? col.editable(node.row) : !!col.editable;
    if (!editable) return;
    const val = getVal(node.row, col.key);
    editing({ r, c, value: val == null ? "" : String(val) });
  };
  const scrollToRow = (r: number) => {
    if (mode !== "virtual" || !bodyEl) return;
    const st = scrollTop(); const vh = viewportH(); const top = r * rowH; const bottom = top + rowH;
    if (top < st) bodyEl.scrollTop = top; else if (bottom > st + vh) bodyEl.scrollTop = bottom - vh;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const ed = editing();
    if (ed) {
      if (e.key === "Enter") { e.preventDefault(); commitEdit(e.shiftKey ? -1 : 1); }
      else if (e.key === "Escape") { e.preventDefault(); editing(null); }
      else if (e.key === "Tab") { e.preventDefault(); commitEdit(0); const f = focus(); if (f) { setCell(f.r, f.c + (e.shiftKey ? -1 : 1)); const f2 = focus(); if (f2) startEdit(f2.r, f2.c); } }
      return;
    }
    const f = focus(); const v = displayRows(); const cs = visibleCols();
    if (!f) { if (["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","Tab"].includes(e.key)) { e.preventDefault(); if (v.length) setCell(0,0); } return; }
    const maxR = Math.max(0, v.length - 1); const maxC = Math.max(0, cs.length - 1);
    const pageRows = Math.max(1, Math.floor(viewportH() / rowH) - 1);
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); setCell(f.r + 1, f.c, e.shiftKey); scrollToRow(focus()!.r); break;
      case "ArrowUp": e.preventDefault(); setCell(f.r - 1, f.c, e.shiftKey); scrollToRow(focus()!.r); break;
      case "ArrowLeft": e.preventDefault(); setCell(f.r, f.c - 1, e.shiftKey); break;
      case "ArrowRight": e.preventDefault(); setCell(f.r, f.c + 1, e.shiftKey); break;
      case "Tab": e.preventDefault(); setCell(f.r, f.c + (e.shiftKey ? -1 : 1), false); break;
      case "Home": e.preventDefault(); if (e.ctrlKey || e.metaKey) setCell(0, 0, e.shiftKey); else setCell(f.r, 0, e.shiftKey); scrollToRow(focus()!.r); break;
      case "End": e.preventDefault(); if (e.ctrlKey || e.metaKey) setCell(maxR, maxC, e.shiftKey); else setCell(f.r, maxC, e.shiftKey); scrollToRow(focus()!.r); break;
      case "PageDown": e.preventDefault(); setCell(f.r + pageRows, f.c, e.shiftKey); scrollToRow(focus()!.r); break;
      case "PageUp": e.preventDefault(); setCell(f.r - pageRows, f.c, e.shiftKey); scrollToRow(focus()!.r); break;
      case "Enter": {
        e.preventDefault();
        const node = rowAt(f.r);
        if (node?.kind === "row") {
          const col = cs[f.c]; const editable = col && (typeof col.editable === "function" ? col.editable(node.row) : !!col.editable);
          if (editable) startEdit(f.r, f.c); else if (onRowAction) onRowAction(node.row);
        } else if (node?.kind === "group") toggleGroup(node.depthPath);
        break;
      }
      case "c": if (e.ctrlKey || e.metaKey) { e.preventDefault(); copySelection(); } break;
      case "a": if ((e.ctrlKey || e.metaKey) && (selMode === "multiple" || selMode === "row")) { e.preventDefault(); selectAllRows(true); } break;
      case "Escape": anchor(null); focus(null); break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const node = rowAt(f.r); const col = cs[f.c];
          const editable = node?.kind === "row" && col && (typeof col.editable === "function" ? col.editable(node.row) : !!col.editable);
          if (editable) { e.preventDefault(); editing({ r: f.r, c: f.c, value: e.key }); }
        }
    }
  };

  const menuItems = () => {
    const c = ctx(); const items: any[] = [];
    if (!c) return items;
    if (c.kind === "header" && c.colKey) {
      const key = c.colKey;
      items.push({ label: "Sort ascending", onSelect: () => { sorts([{ key, dir: "asc" }]); page(1); } });
      items.push({ label: "Sort descending", onSelect: () => { sorts([{ key, dir: "desc" }]); page(1); } });
      items.push({ label: "Clear sort", onSelect: () => sorts(sorts().filter((s) => s.key !== key)) });
      items.push({ separator: true, label: "" });
      items.push({ label: "Pin left", onSelect: () => pinColumn(key, "left") });
      items.push({ label: "Pin right", onSelect: () => pinColumn(key, "right") });
      items.push({ label: "Unpin", onSelect: () => pinColumn(key, false) });
      items.push({ separator: true, label: "" });
      items.push({ label: "Auto size", onSelect: () => autoSizeColumn(key) });
      items.push({ label: "Hide column", onSelect: () => toggleColumn(key) });
      items.push({ label: "Move left", onSelect: () => moveColumn(key, -1) });
      items.push({ label: "Move right", onSelect: () => moveColumn(key, 1) });
      const hidden = allCols().filter((x) => x.visible === false);
      if (hidden.length) { items.push({ separator: true, label: "" }); for (const hcol of hidden) items.push({ label: `Show ${toStr(hcol.header ?? hcol.key)}`, onSelect: () => toggleColumn(hcol.key) }); }
      items.push({ separator: true, label: "" });
      items.push({ label: "Clear filters", onSelect: () => clearFilters() });
      items.push({ label: "Export CSV", onSelect: () => exportCsv(false) });
    } else if (c.kind === "cell") {
      items.push({ label: "Copy", onSelect: () => copySelection() });
      items.push({ label: "Export CSV", onSelect: () => exportCsv(false) });
      if (selMode === "cell") items.push({ label: "Export selection", onSelect: () => exportCsv(true) });
      if (c.rowIndex != null) {
        const node = rowAt(c.rowIndex);
        if (node?.kind === "row" && onRowAction) { items.push({ separator: true, label: "" }); items.push({ label: "Row action…", onSelect: () => onRowAction(node.row) }); }
        if (node?.kind === "row" && c.colIndex != null) {
          const col = visibleCols()[c.colIndex];
          const editable = col && (typeof col.editable === "function" ? col.editable(node.row) : !!col.editable);
          if (editable) { items.push({ separator: true, label: "" }); items.push({ label: "Edit cell", onSelect: () => startEdit(c.rowIndex!, c.colIndex!) }); }
        }
      }
    }
    return items;
  };

  const showCtxMenu = (x: number, y: number) => { ctxPos({ x, y }); };
  const hideCtxMenu = () => { ctxPos(null); ctx(null); };
  if (typeof window !== "undefined") {
    window.addEventListener("mouseup", () => { dragging(false); });
    window.addEventListener("mousedown", (e: MouseEvent) => { const t = e.target as HTMLElement | null; if (!t?.closest?.(".sp-dt-ctx")) hideCtxMenu(); });
    window.addEventListener("scroll", () => { if (ctxPos()) hideCtxMenu(); }, true);
  }

  const headerCell = (col: DataTableColumn<Row>, ci: number) => {
    const sortIdx = () => sorts().findIndex((s) => s.key === col.key);
    const sortMark = () => { const i = sortIdx(); if (i < 0) return col.sortable ? "↕" : ""; const s = sorts()[i]!; const arrow = s.dir === "asc" ? "↑" : "↓"; return sorts().length > 1 ? `${arrow}${i + 1}` : arrow; };
    const left = () => leftOffsets()[ci] ?? 0;
    const right = () => rightOffsets()[ci] ?? 0;
    const stickyStyle = () => col.pinned === "left" ? `position:sticky;left:${left()}px;z-index:4;` : col.pinned === "right" ? `position:sticky;right:${right()}px;z-index:4;` : stickyHeader ? `position:sticky;top:0;z-index:3;` : "";
    return h("th", {
      class: () => cn("sp-dt-th", col.align && `sp-table--${col.align}`, col.pinned && "sp-dt-pinned", sortIdx() >= 0 && "is-sorted"),
      style: () => `width:${col.width ?? 140}px;min-width:${col.minWidth ?? 60}px;${stickyStyle()}`,
      scope: "col",
      draggable: "true",
      ondragstart: (e: DragEvent) => { onColDragStart(col.key); e.dataTransfer?.setData("text/plain", col.key); },
      ondragover: (e: DragEvent) => { e.preventDefault(); },
      ondrop: (e: DragEvent) => { e.preventDefault(); onColDrop(col.key); },
      oncontextmenu: () => { ctx({ kind: "header", colKey: col.key, colIndex: ci }); },
      onclick: (e: MouseEvent) => { if ((e.target as HTMLElement)?.closest?.(".sp-dt-resize")) return; if (col.sortable) toggleSort(col.key, e.shiftKey); },
      ondblclick: (e: MouseEvent) => { if ((e.target as HTMLElement)?.closest?.(".sp-dt-resize")) return; autoSizeColumn(col.key); },
    }, [
      h("div", { class: "sp-dt-th-inner" }, [
        h("span", { class: "sp-dt-th-label", title: typeof col.header === "string" ? col.header : col.key }, col.header as any),
        col.sortable ? h("span", { class: () => `sp-data-table-arrow${sortIdx() >= 0 ? " is-active" : ""}` }, () => sortMark()) : null,
        h("span", { class: "sp-dt-resize", title: "Drag to resize", onpointerdown: (e: PointerEvent) => startResize(e, col.key), onclick: (e: MouseEvent) => e.stopPropagation(), ondblclick: (e: MouseEvent) => { e.stopPropagation(); autoSizeColumn(col.key); } }),
      ]),
    ]);
  };

  const filterRow = () => {
    const cs = visibleCols();
    const has = cs.some((c) => getFilter(c));
    if (!has) return null;
    return h("tr", { class: "sp-dt-filter-row" }, cs.map((col, ci) => {
      const ft = getFilter(col);
      const left = () => leftOffsets()[ci] ?? 0;
      const right = () => rightOffsets()[ci] ?? 0;
      const sticky = () => col.pinned === "left" ? `position:sticky;left:${left()}px;z-index:2;background:var(--card);` : col.pinned === "right" ? `position:sticky;right:${right()}px;z-index:2;background:var(--card);` : "background:var(--card);";
      if (!ft) return h("th", { class: "sp-dt-filter-cell", style: sticky });
      if (ft === "select") {
        const opts = getFilterOptions(col);
        return h("th", { class: "sp-dt-filter-cell", style: sticky }, h("select", { class: "sp-dt-filter-input sp-dt-filter-select", value: () => colFilters()[col.key]?.value ?? "", onchange: (e: Event) => setFilter(col.key, { value: (e.target as HTMLSelectElement).value }, "select") }, [h("option", { value: "" }, "All"), ...opts.map((o) => h("option", { value: o.value }, o.label))]));
      }
      if (ft === "number" || ft === "date") {
        const inputType = ft === "number" ? "number" : "date";
        return h("th", { class: "sp-dt-filter-cell", style: sticky }, h("div", { class: "sp-dt-filter-range" }, [
          h("input", { class: "sp-input sp-dt-filter-input", type: inputType, placeholder: ft === "number" ? "Min" : "From", value: () => colFilters()[col.key]?.value ?? "", oninput: (e: Event) => setFilter(col.key, { value: (e.target as HTMLInputElement).value }, ft) }),
          h("input", { class: "sp-input sp-dt-filter-input", type: inputType, placeholder: ft === "number" ? "Max" : "To", value: () => colFilters()[col.key]?.value2 ?? "", oninput: (e: Event) => setFilter(col.key, { value2: (e.target as HTMLInputElement).value }, ft) }),
        ]));
      }
      return h("th", { class: "sp-dt-filter-cell", style: sticky }, h("input", { class: "sp-input sp-dt-filter-input", type: "text", placeholder: "Filter…", value: () => colFilters()[col.key]?.value ?? "", oninput: (e: Event) => setFilter(col.key, { value: (e.target as HTMLInputElement).value }, "text") }));
    }));
  };

  const bodyRows = () => {
    const w = windowed();
    const cs = visibleCols();
    const startIndex = w.start;
    const items = w.items;
    const rowsOut: any[] = [];

    if (mode === "virtual" && w.top > 0) rowsOut.push(h("tr", { class: "sp-dt-spacer", "aria-hidden": "true" }, h("td", { colspan: String(cs.length), style: `height:${w.top}px;padding:0;border:0;` })));

    items.forEach((node, i) => {
      const realIndex = mode === "virtual" ? startIndex + i : i;
      if (node.kind === "group") {
        rowsOut.push(h("tr", { class: "sp-dt-group-row", onclick: () => toggleGroup(node.depthPath) },
          h("td", { colspan: String(cs.length), class: "sp-dt-group-cell", style: `padding-left:${12 + node.level * 20}px;` }, [
            h("span", { class: "sp-dt-caret" }, () => expanded().has(node.depthPath) ? "▾" : "▸"),
            h("span", { class: "sp-dt-group-label" }, `${toStr(node.value) || "(empty)"}`),
            h("span", { class: "sp-dt-group-count" }, ` (${node.count})`),
          ])));
        return;
      }
      const row = node.row;
      const rowId = keyOf(row, node.rowIndex);
      const isRowSelected = () => selectedRows().has(rowId);
      rowsOut.push(h("tr", {
        class: () => { const f = focus(); return cn("sp-dt-row", isRowSelected() && "is-selected", f?.r === realIndex && "is-focused"); },
        "data-row-index": String(realIndex),
        onclick: (e: MouseEvent) => {
          if (selMode === "row" || selMode === "multiple") {
            const multi = selMode === "multiple";
            const next = new Set(multi ? selectedRows() : []);
            if (multi && (e.ctrlKey || e.metaKey)) { if (next.has(rowId)) next.delete(rowId); else next.add(rowId); }
            else if (multi && e.shiftKey && anchor()) {
              const v = displayRows(); const a = anchor()!.r; const [r1, r2] = [Math.min(a, realIndex), Math.max(a, realIndex)];
              for (let rr = r1; rr <= r2; rr++) { const n = v[rr]; if (n?.kind === "row") next.add(keyOf(n.row, n.rowIndex)); }
            } else { if (!multi) next.clear(); if (next.has(rowId) && multi && !e.ctrlKey && !e.shiftKey) next.delete(rowId); else next.add(rowId); }
            selectedRows(next); onSelectionChange?.(sortedRows().filter((r, idx) => next.has(keyOf(r, idx))));
          }
          if (!anchor()) anchor({ r: realIndex, c: 0 }); focus({ r: realIndex, c: focus()?.c ?? 0 });
        },
        ondblclick: () => { if (onRowAction) onRowAction(row); },
      }, cs.map((col, ci) => {
        const left = () => leftOffsets()[ci] ?? 0;
        const right = () => rightOffsets()[ci] ?? 0;
        const pinnedStyle = () => col.pinned === "left" ? `position:sticky;left:${left()}px;z-index:1;background:var(--sp-dt-cell-bg, var(--card));` : col.pinned === "right" ? `position:sticky;right:${right()}px;z-index:1;background:var(--sp-dt-cell-bg, var(--card));` : "";
        const cellSelected = () => selMode === "cell" && isCellSelected(realIndex, ci);
        const isEditing = () => { const ed = editing(); return !!ed && ed.r === realIndex && ed.c === ci; };
        const isFocusedCell = () => { const f = focus(); return selMode === "cell" && f?.r === realIndex && f?.c === ci; };
        return h("td", {
          class: () => cn("sp-dt-td", col.align && `sp-table--${col.align}`, col.pinned && "sp-dt-pinned", cellSelected() && "is-cell-selected", isFocusedCell() && "is-focused-cell", isEditing() && "is-editing"),
          style: () => `width:${col.width ?? 140}px;min-width:${col.minWidth ?? 60}px;${pinnedStyle()}`,
          onmousedown: (e: MouseEvent) => { if (selMode !== "cell" || e.button !== 0) return; dragging(true); setCell(realIndex, ci, e.shiftKey); },
          onmouseenter: () => { if (selMode !== "cell" || !dragging()) return; focus({ r: realIndex, c: ci }); },
          ondblclick: (e: MouseEvent) => { e.stopPropagation(); const editable = typeof col.editable === "function" ? col.editable(row) : !!col.editable; if (editable) startEdit(realIndex, ci); else if (onRowAction) onRowAction(row); },
          oncontextmenu: () => { ctx({ kind: "cell", colKey: col.key, rowIndex: realIndex, colIndex: ci }); if (selMode === "cell" && !isCellSelected(realIndex, ci)) setCell(realIndex, ci); },
        }, () => {
          const ed = editing();
          if (ed && ed.r === realIndex && ed.c === ci) {
            const editorType = col.editor ?? "text";
            if (editorType === "select" && col.editorOptions) {
              return h("select", { class: "sp-input sp-dt-editor", value: () => editing()?.value ?? "", onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; const cur = editing(); if (cur) editing({ ...cur, value: v }); commitEdit(0); }, onblur: () => commitEdit(0), onkeydown: (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); editing(null); } e.stopPropagation(); } }, col.editorOptions.map((o) => h("option", { value: o.value }, o.label)));
            }
            return h("input", { class: "sp-input sp-dt-editor", type: editorType === "number" ? "number" : editorType === "date" ? "date" : "text", value: () => editing()?.value ?? "", oninput: (e: Event) => { const v = (e.target as HTMLInputElement).value; const cur = editing(); if (cur) editing({ ...cur, value: v }); }, onblur: () => commitEdit(0), onkeydown: (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); commitEdit(e.shiftKey ? -1 : 1); } else if (e.key === "Escape") { e.preventDefault(); editing(null); } e.stopPropagation(); } });
          }
          return (col.cell ? col.cell(row) : (getVal(row, col.key) as any)) ?? "";
        });
      })));
    });

    if (mode === "virtual" && w.bottom > 0) rowsOut.push(h("tr", { class: "sp-dt-spacer", "aria-hidden": "true" }, h("td", { colspan: String(cs.length), style: `height:${w.bottom}px;padding:0;border:0;` })));
    if (items.length === 0) rowsOut.push(h("tr", {}, h("td", { class: "sp-table-empty sp-dt-empty", colspan: String(Math.max(1, cs.length)) }, () => isLoading() ? "Loading…" : (empty as any))));
    return rowsOut;
  };

  const toolbar = h("div", { class: "sp-dt-toolbar" }, [
    h("div", { class: "sp-dt-toolbar-left" }, [
      h("input", { class: "sp-input sp-dt-global-filter", type: "text", placeholder: filterPlaceholder, value: () => globalQuery(), oninput: (e: Event) => { globalQuery((e.target as HTMLInputElement).value); page(1); } }),
      h("span", { class: "sp-dt-count" }, () => { const total = rows.length; const shown = sortedRows().length; return shown === total ? `${total} rows` : `${shown} / ${total} rows`; }),
    ]),
    h("div", { class: "sp-dt-toolbar-right" }, [
      h("div", { class: "sp-dt-colmenu" }, [
        h("button", { type: "button", class: "sp-btn sp-btn--sm sp-btn--outline sp-dt-colmenu-btn", onclick: (e: MouseEvent) => { const el = (e.currentTarget as HTMLElement).nextElementSibling as HTMLElement | null; if (el) el.toggleAttribute("data-open"); } }, "Columns ▾"),
        h("div", { class: "sp-dt-colmenu-panel" }, [
          ...allCols().map((col) => h("label", { class: "sp-dt-colmenu-item" }, [h("input", { type: "checkbox", checked: () => colState().find((c) => c.key === col.key)?.visible !== false, onchange: () => toggleColumn(col.key) }), h("span", {}, typeof col.header === "string" ? col.header : col.key)])),
          h("div", { class: "sp-dt-colmenu-actions" }, [
            h("button", { type: "button", class: "sp-btn sp-btn--sm sp-btn--ghost", onclick: () => colState(colState().map((c) => ({ ...c, visible: true }))) }, "Show all"),
            h("button", { type: "button", class: "sp-btn sp-btn--sm sp-btn--ghost", onclick: () => { colState(initialColumns.map((c, i) => ({ ...c, visible: c.visible !== false, _i: i }))); sorts([]); colFilters({}); globalQuery(""); page(1); } }, "Reset"),
          ]),
        ]),
      ]),
      h("button", { type: "button", class: "sp-btn sp-btn--sm sp-btn--outline", onclick: () => exportCsv(false) }, "Export CSV"),
      (selMode === "cell" ? h("button", { type: "button", class: "sp-btn sp-btn--sm sp-btn--ghost", onclick: () => copySelection() }, "Copy") : null),
    ]),
  ]);

  const table = h("table", { class: () => cn("sp-table sp-dt-table", `sp-dt--${size}`), style: () => `min-width:${totalWidth()}px;` }, [
    h("thead", { class: "sp-dt-thead" }, [h("tr", { class: "sp-dt-header-row" }, () => visibleCols().map((col, ci) => headerCell(col, ci))), () => filterRow()]),
    h("tbody", { class: "sp-dt-tbody" }, () => bodyRows()),
  ]);

  const body = h("div", {
    class: "sp-dt-body",
    style: typeof height === "number" ? `height:${height}px;` : typeof height === "string" ? `height:${height};` : (mode === "virtual" ? "height:420px;" : undefined),
    tabindex: "0",
    onscroll: (e: Event) => { scrollTop((e.currentTarget as HTMLDivElement).scrollTop); },
    onkeydown: onKeyDown,
  }, table) as HTMLDivElement;
  bodyEl = body;
  queueMicrotask(() => {
    if (bodyEl) {
      viewportH(bodyEl.clientHeight || 420);
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => { if (bodyEl) viewportH(bodyEl.clientHeight || 420); });
        ro.observe(bodyEl);
      }
    }
  });

  const footer = h("div", { class: "sp-dt-footer" }, [
    h("div", { class: "sp-dt-footer-left" }, () => {
      const parts: string[] = [];
      const selCount = selectedRows().size; if (selCount > 0) parts.push(`${selCount} selected`);
      const a = anchor(); const f = focus(); if (selMode === "cell" && a && f) { const rN = Math.abs(a.r - f.r) + 1; const cN = Math.abs(a.c - f.c) + 1; if (rN > 1 || cN > 1) parts.push(`Range ${rN}×${cN}`); }
      const s = sorts(); if (s.length) parts.push(`Sort: ${s.map((x) => `${x.key} ${x.dir}`).join(", ")}`);
      return parts.join(" · ") || "Ready";
    }),
    h("div", { class: "sp-dt-footer-right" }, () => { if (mode !== "pagination" || pageSize <= 0) return null as any; return Pagination({ page: () => page(), pageCount: () => totalPages(), onPageChange: (p: number) => page(p) }); }),
  ]);

  return h("div", { ...rest, class: mergeClass("sp-data-table sp-dt", cls) }, [
    toolbar,
    h("div", { class: "sp-dt-shell", oncontextmenu: (e: MouseEvent) => { e.preventDefault(); showCtxMenu(e.clientX, e.clientY); } }, [
      body,
      () => {
        const pos = ctxPos(); if (!pos) return null;
        const items = menuItems(); if (!items.length) return null;
        return h("div", { class: "sp-menu sp-menu-dropdown sp-dt-ctx", role: "menu", style: `position:fixed;left:${pos.x}px;top:${pos.y}px;z-index:50;min-width:190px;` }, items.map((it: any) => it.separator ? h("div", { class: "sp-menu-separator", role: "separator" }) : h("button", { type: "button", class: "sp-menu-item", role: "menuitem", onclick: () => { hideCtxMenu(); it.onSelect?.(); } }, it.label)));
      },
    ]),
    footer,
  ]);
}

export const DataGrid = DataTable;
