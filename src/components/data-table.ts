import { effect, h, signal, untrack } from "sigpro";
import { t } from "../lang/index.ts";
import type { Child } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
import { createDnd } from "../core/dnd.ts";
import { Icon } from "./icon.ts";
import { Tooltip } from "./tooltip.ts";
import { Button } from "./button.ts";
import { Checkbox } from "./checkbox.ts";
import { ContextMenu } from "./context-menu.ts";
import { downloadXlsx } from "./data-table-xls.ts";
import { DatePickerRange } from "./date-picker.ts";
import { Input } from "./input.ts";
import type { MenuEntry } from "./menu.ts";
import { Pagination } from "./pagination.ts";
import { Select } from "./select.ts";
import type {
  DataTableCellRef,
  DataTableCellStyle,
  DataTableColumn,
  DataTableFilter,
  DataTableRowStyle,
  DataTableFilterOption,
  DataTableMode,
  DataTableProps,
  DataTableRange,
  DataTableSelect,
  DataTableSelection,
  DataTableSize,
  DataTableSort,
  DataTableFilterChange,
  DataTableSortChange,
  FilterType,
  SortDir,
} from "./data-table-types.ts";
import {
  clamp,
  cmp,
  csvEscape,
  download,
  FUNNEL,
  getVal,
  isoDate,
  LEAD_W,
  OVERSCAN,
  parseIso,
  ROW_H,
  toStr,
} from "./data-table-utils.ts";

export type {
  DataTableCellRef,
  DataTableCellStyle,
  DataTableRowStyle,
  DataTableColumn,
  DataTableFilter,
  DataTableFilterOption,
  DataTableMode,
  DataTableProps,
  DataTableRange,
  DataTableSelect,
  DataTableSelection,
  DataTableSize,
  DataTableSort,
  DataTableFilterChange,
  DataTableSortChange,
  FilterType,
  SortDir,
} from "./data-table-types.ts";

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
    rows: rowsProp,
    rowKey,
    size = "default",
    mode: modeProp,
    height: heightProp,
    pageSize: pageSizeProp,
    pin = [],
    autofit = true,
    select = false,
    cellSelection = true,
    filterKey,
    filterPlaceholder,
    groupBy = [],
    stickyHeader = true,
    empty,
    loading,
    onSelectionChange,
    onRowAction,
    onFilterChange,
    onSortChange,
    rowStyle: _rowStyle,
    rowClass: _rowClass,
    class: cls,
    ...rest
  } = props;

  const mode: DataTableMode =
    modeProp ?? (pageSizeProp != null ? "pagination" : "virtual");
  const pageSize = pageSizeProp ?? 20;
  const rowH = ROW_H[size] ?? ROW_H.default;
  const height = heightProp ?? (mode === "virtual" ? 420 : undefined);

  const pinSet = new Set(pin);
  const groupKeys = signal<string[]>(groupBy.filter(Boolean));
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
  const scrollLeft = signal(0);
  const viewportH = signal(typeof height === "number" ? height : 420);
  const viewportW = signal(0);
  const autofitState = signal(autofit);
  const selectedRows = signal<Set<string | number>>(new Set());
  const anchor = signal<{ r: number; c: number } | null>(null);
  const focus = signal<{ r: number; c: number } | null>(null);
  const dragging = signal(false);
  const ctx = signal<CtxTarget>(null);
  const dragCol = signal<string | null>(null);
  const rowDragId = signal<string | null>(null);
  let viewportEl: HTMLElement | null = null;

  const isLoading = () =>
    typeof loading === "function" ? loading() : !!loading;
  const getRows = (): Row[] =>
    typeof (rowsProp as any) === "function" ? (rowsProp as any)() : (rowsProp as Row[]);
  const keyOf = (row: Row, index: number): string | number =>
    rowKey ? rowKey(row, index) : index;
  const getFilter = (c: DataTableColumn<Row>): FilterType | null =>
    !c.filter ? null : typeof c.filter === "string" ? c.filter : c.filter.type;
  const getFilterOptions = (c: DataTableColumn<Row>) =>
    typeof c.filter === "object" && c.filter.options
      ? c.filter.options
      : (c.filterOptions ?? []);
  const rowDragEnabled = () => !!props.rowDraggable && !props.groupBy?.length;
  const dragLeadIdx = () => (rowDragEnabled() ? 0 : -1);
  const selectLeadIdx = () => (select ? (rowDragEnabled() ? 1 : 0) : -1);
  const leadCount = () => (rowDragEnabled() ? 1 : 0) + (select ? 1 : 0);
  const leadWidth = () => leadCount() * LEAD_W;

  /* ---- pipeline: filter → sort → group -------------------------------- */

  // Memoization caches for the derived pipeline. Each level is cached by the
  // identity of its signal inputs; recomputation happens only when an input changes.
  let _filteredCache: { row: Row; rowIndex: number }[] | null = null;
  let _filteredKey: [string, Record<string, DataTableFilter>, ReturnType<typeof allCols>, Row[]] | null = null;

  const filtered = (): { row: Row; rowIndex: number }[] => {
    const gq = globalQuery().trim().toLowerCase();
    const f = colFilters();
    const colsAll = allCols();
    const rowsArr = getRows();
    // Check cache by input identity.
    if (_filteredCache && _filteredKey) {
      const [prevGQ, prevF, prevCols, prevRows] = _filteredKey;
      if (gq === prevGQ && f === prevF && colsAll === prevCols && rowsArr === prevRows) return _filteredCache;
    }
    const out: { row: Row; rowIndex: number }[] = [];
    rowsArr.forEach((row, rowIndex) => {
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
    _filteredCache = out;
    _filteredKey = [gq, f, colsAll, rowsArr];
    return out;
  };

  let _sortedRowsCache: { row: Row; rowIndex: number }[] | null = null;
  let _sortedRowsKey: [ReturnType<typeof filtered>, DataTableSort[], ReturnType<typeof allCols>] | null = null;

  const sortedRows = (): { row: Row; rowIndex: number }[] => {
    const srt = sorts();
    const list = filtered();
    if (!srt.length) return list;
    // Check cache.
    if (_sortedRowsCache && _sortedRowsKey) {
      const [prevList, prevSrt, prevCols] = _sortedRowsKey;
      if (list === prevList && srt === prevSrt) return _sortedRowsCache;
    }
    const colsAll = allCols();
    // Map key→column once: the sort comparator runs O(n log n) times.
    const colByKey = new Map(colsAll.map((c) => [c.key, c]));
    const decorated = list.map((item, i) => ({ ...item, i }));
    decorated.sort((a, b) => {
      for (const { key, dir } of srt) {
        const col = colByKey.get(key);
        const av = col?.sortValue ? col.sortValue(a.row) : getVal(a.row, key);
        const bv = col?.sortValue ? col.sortValue(b.row) : getVal(b.row, key);
        const r = cmp(av, bv);
        if (r !== 0) return dir === "asc" ? r : -r;
      }
      return a.i - b.i;
    });
    _sortedRowsCache = decorated.map((d) => ({ row: d.row, rowIndex: d.rowIndex }));
    _sortedRowsKey = [list, srt, colsAll];
    return _sortedRowsCache;
  };

  let _viewCache: RowNode<Row>[] | null = null;
  let _viewKey: [ReturnType<typeof sortedRows>, string[], Set<string>] | null = null;

  const view = (): RowNode<Row>[] => {
    const src = sortedRows();
    const keys = groupKeys().filter(Boolean);
    // Check cache.
    if (_viewCache && _viewKey) {
      const [prevSrc, prevKeys, prevClosed] = _viewKey;
      if (src === prevSrc && keys.length === prevKeys.length && keys.every((k, i) => k === prevKeys[i]) && collapsed() === prevClosed) return _viewCache;
    }
    if (!keys.length) {
      _viewCache = src.map(({ row, rowIndex }, i) => ({
        kind: "row" as const,
        row,
        rowIndex,
        level: 0,
        leafIndex: i,
      }));
      _viewKey = [src, keys, collapsed()];
      return _viewCache;
    }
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
    _viewCache = out;
    _viewKey = [src, keys, closed];
    return out;
  };

  let _leafRowsCache: Leaf<Row>[] | null = null;
  let _leafRowsKey: RowNode<Row>[] | null = null;

  const leafRows = (): Leaf<Row>[] => {
    const v = view();
    // Check cache.
    if (_leafRowsCache && _leafRowsKey && v === _leafRowsKey) return _leafRowsCache;
    _leafRowsCache = v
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
    _leafRowsKey = v;
    return _leafRowsCache;
  };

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
      const avail = Math.max(160, viewportW() - leadWidth());
      const total = base.reduce((a, b) => a + b, 0) || 1;
      const factor = avail / total;
      const mins = cols.map((c) => c.minWidth ?? 56);
      const widths = base.map((b, i) => Math.max(mins[i]!, Math.round(b * factor)));
      // Rounding each column independently makes the sum drift a few px from
      // `avail`, leaving a gap (or overflow) at the right edge. Distribute the
      // remainder over the widest columns so the row fills the viewport exactly.
      let diff = avail - widths.reduce((a, b) => a + b, 0);
      if (diff !== 0) {
        const order = widths.map((_, i) => i).sort((a, b) => widths[b]! - widths[a]!);
        for (const i of order) {
          if (diff === 0) break;
          const step = diff > 0 ? 1 : -1;
          const w = widths[i]! + step;
          if (w >= mins[i]!) {
            widths[i] = w;
            diff -= step;
          }
        }
      }
      cols.forEach((c, i) => map.set(c.key, widths[i]!));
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
    const w = widthOf(col);
    let s = `width:${w}px;min-width:${w}px;max-width:${w}px`;
    const sticky = stickyHeader || !!col.pinned;
    if (sticky) s += ";position:sticky";
    if (stickyHeader) s += ";top:0";
    if (col.pinned === "left") s += `;left:${leftOffset(ci)}px`;
    else if (col.pinned === "right") s += `;right:${rightOffset(ci)}px`;
    return s;
  };

  const bodyStyle = (col: DataTableColumn<Row>, ci: number): string => {
    const w = widthOf(col);
    let s = `width:${w}px;min-width:${w}px;max-width:${w}px`;
    if (col.pinned === "left")
      s += `;position:sticky;left:${leftOffset(ci)}px`;
    else if (col.pinned === "right")
      s += `;position:sticky;right:${rightOffset(ci)}px`;
    return s;
  };

  /* ---- column virtualization ------------------------------------------ */

  // Only the visible horizontal slice of cells is rendered per body row;
  // pinned columns stay mounted and skipped columns collapse into spacer cells.
  const COL_OVERSCAN = 2;
  type ColEntry = { col: DataTableColumn<Row>; ci: number };
  type ColWindow = {
    left: ColEntry[];
    mid: ColEntry[];
    right: ColEntry[];
    skipBefore: number;
    skipAfter: number;
  };

  let lastColWinKey = "";
  let lastColWin: ColWindow = {
    left: [],
    mid: [],
    right: [],
    skipBefore: 0,
    skipAfter: 0,
  };

  const computeColWindow = (): ColWindow => {
    const cs = visibleCols();
    const n = cs.length;
    if (!n) {
      const empty: ColWindow = {
        left: [],
        mid: [],
        right: [],
        skipBefore: 0,
        skipAfter: 0,
      };
      if (lastColWinKey !== "empty") {
        lastColWinKey = "empty";
        lastColWin = empty;
      }
      return lastColWin;
    }
    let L = 0;
    while (L < n && cs[L]!.pinned === "left") L++;
    let U = n;
    while (U > L && cs[U - 1]!.pinned === "right") U--;

    const widths = cs.map(widthOf);
    const leftBlockW =
      leadWidth() + widths.slice(0, L).reduce((s, w) => s + w, 0);
    const rightBlockW = widths.slice(U).reduce((s, w) => s + w, 0);
    const totalW = leadWidth() + widths.reduce((s, w) => s + w, 0);
    const vw = viewportW();
    const sl = scrollLeft();

    let start = L;
    let end = U;
    if (vw > 0 && U > L && totalW > vw) {
      const visStart = sl + leftBlockW;
      const visEnd = sl + vw - rightBlockW;
      let x = leftBlockW;
      let first = -1;
      let last = -1;
      if (visEnd > visStart) {
        for (let i = L; i < U; i++) {
          const c0 = x;
          const c1 = c0 + widths[i]!;
          x = c1;
          if (c1 > visStart && c0 < visEnd) {
            if (first < 0) first = i;
            last = i;
          }
        }
      }
      if (first >= 0) {
        start = Math.max(L, first - COL_OVERSCAN);
        end = Math.min(U, last + 1 + COL_OVERSCAN);
      } else {
        start = L;
        end = L;
      }
    }

    const key = `${n}|${L}|${U}|${start}|${end}|` + cs
      .map((c, i) => `${c.key}:${widths[i]}`)
      .join(",");
    if (key === lastColWinKey) return lastColWin;
    lastColWinKey = key;
    const entries = (from: number, to: number): ColEntry[] =>
      cs.slice(from, to).map((col, i) => ({ col, ci: from + i }));
    const mid = entries(start, end);
    lastColWin = {
      left: entries(0, L),
      mid,
      right: entries(U, n),
      skipBefore: mid.length ? mid[0]!.ci - L : Math.max(0, U - L),
      skipAfter: mid.length
        ? U - (mid[mid.length - 1]!.ci + 1)
        : 0,
    };
    return lastColWin;
  };

  let activeColWin = computeColWindow();
  const colWindowState = signal<ColWindow>(activeColWin);
  const syncColWindow = () => {
    const next = computeColWindow();
    if (next !== activeColWin) {
      activeColWin = next;
      colWindowState(next);
    }
  };

  /** Semantic style object → inline CSS declarations (leading ";" included). */
  const styleToCss = (st?: DataTableCellStyle): string => {
    if (!st) return "";
    let s = "";
    if (st.background) s += `;background:${st.background}`;
    if (st.color) s += `;color:${st.color}`;
    if (st.bold) s += ";font-weight:600";
    if (st.italic) s += ";font-style:italic";
    return s;
  };

  /** Semantic cell style → inline CSS, appended to the structural bodyStyle. */
  const userCellStyle = (col: DataTableColumn<Row>, row: Row): string =>
    styleToCss(col.cellStyle?.(row, getVal(row, col.key)));

  /** Semantic row style → inline CSS appended to every <td> of the row. */
  const userRowStyle = (row: Row): string => styleToCss(props.rowStyle?.(row));
  const leadLeft = (idx: number) => `left:${idx * LEAD_W}px;`;
  const leadHeadStyle = (idx = 0) =>
    `width:${LEAD_W}px;min-width:${LEAD_W}px;position:sticky;${leadLeft(idx)}${
      stickyHeader ? "top:0;" : ""
    }z-index:8`;
  const leadBodyStyle = (idx = 0) =>
    `width:${LEAD_W}px;min-width:${LEAD_W}px;position:sticky;${leadLeft(idx)}z-index:5;`;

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

  const rangeText = (includeHeaders = false): string => {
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
    if (includeHeaders) {
      const head: string[] = [];
      for (let c = c1; c <= c2; c++) {
        const col = cs[c];
        if (col) head.push(toStr(col.header ?? col.key));
      }
      lines.push(head.join("\t"));
    }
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

  const copySelection = async (withHeaders = false) => {
    const text = rangeText(withHeaders);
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

  /** Emit filter state + filtered rows (current sort order) to onFilterChange. */
  const fireFilterChange = () => {
    if (!onFilterChange) return;
    const list = sortedRows();
    onFilterChange({
      global: globalQuery(),
      columns: colFilters(),
      rows: list.map((x) => x.row),
      rowIndexes: list.map((x) => x.rowIndex),
    });
  };

  /** Emit sort state + rows in the current order to onSortChange. */
  const fireSortChange = () => {
    if (!onSortChange) return;
    const list = sortedRows();
    onSortChange({
      sorts: sorts(),
      rows: list.map((x) => x.row),
      rowIndexes: list.map((x) => x.rowIndex),
    });
  };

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
    fireSortChange();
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
    fireFilterChange();
  };
  const clearFilter = (key: string) => {
    const next = { ...colFilters() };
    delete next[key];
    colFilters(next);
    page(1);
    fireFilterChange();
  };
  const clearFilters = () => {
    colFilters({});
    globalQuery("");
    page(1);
    fireFilterChange();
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
    const floor = col.width ?? col.minWidth ?? 56;
    const w = clamp(Math.max(max * 8 + 36, floor), col.minWidth ?? 56, 560);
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
    groupKeys(groupBy.filter(Boolean));
    collapsed(new Set());
    selectedRows(new Set());
    anchor(null);
    focus(null);
    page(1);
    autofitState(autofit);
    fireFilterChange();
    fireSortChange();
  };

  /** Columns + row nodes for an export scope ("selection" needs anchor+focus). */
  const scopeData = (scope: "all" | "page" | "selection") => {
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
    return { cols, nodes };
  };

  const exportCsv = (scope: "all" | "page" | "selection" = "all") => {
    const { cols, nodes } = scopeData(scope);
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

  const exportXls = (scope: "all" | "page" | "selection" = "all") => {
    const { cols, nodes } = scopeData(scope);
    downloadXlsx("data-table.xlsx", {
      columns: cols.map((c) => ({
        key: c.key,
        header: typeof c.header === "string" ? c.header : c.key,
        // Forward the semantic per-cell style so Excel matches the UI.
        cellStyle: c.cellStyle
          ? (row: unknown) =>
              c.cellStyle?.(row as Row, getVal(row, c.key)) ?? undefined
          : undefined,
      })),
      rows: nodes.map((n) => n.row),
      sheetName: "Data",
    });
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

  const scrollToCol = (ci: number) => {
    if (!viewportEl) return;
    const cs = visibleCols();
    const col = cs[ci];
    if (!col || col.pinned) return;
    const widths = cs.map(widthOf);
    const c0 = leadWidth() + widths.slice(0, ci).reduce((s, w) => s + w, 0);
    const c1 = c0 + (widths[ci] ?? 0);
    const leftPinnedW = cs.reduce(
      (s, c, i) => (c.pinned === "left" ? s + (widths[i] ?? 0) : s),
      0,
    );
    const rightPinnedW = cs.reduce(
      (s, c, i) => (c.pinned === "right" ? s + (widths[i] ?? 0) : s),
      0,
    );
    const stickyLeft = leadWidth() + leftPinnedW;
    const vw = viewportW();
    const sl = viewportEl.scrollLeft;
    let next = sl;
    if (c0 < sl + stickyLeft) next = c0 - stickyLeft;
    else if (c1 > sl + vw - rightPinnedW)
      next = c1 - (vw - rightPinnedW);
    next = Math.max(0, next);
    if (next !== sl) {
      viewportEl.scrollLeft = next;
      scrollLeft(next);
    }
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
          void copySelection(e.shiftKey);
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
    scrollToCol(focus()!.c);
    fireSelection();
  };

  /* ---- context menu ---------------------------------------------------- */

  const menuItems = (): MenuEntry[] => {
    const c = ctx();
    if (!c)
      return [
        { label: () => t("sp.copySelection")(), onSelect: () => void copySelection() },
        {
          label: () => t("sp.copyWithHeaders")(),
          shortcut: "Ctrl+Shift+C",
          onSelect: () => void copySelection(true),
        },
        { label: () => t("sp.exportCsv")(), onSelect: () => exportCsv("all") },
        { label: () => t("sp.exportXlsx")(), onSelect: () => exportXls("all") },
      ];
    if (c.kind === "header") {
      const key = c.colKey;
      const col = allCols().find((x) => x.key === key);
      const items: MenuEntry[] = [
        {
          label: () => t("sp.sortAsc")(),
          onSelect: () => {
            sorts([{ key, dir: "asc" }]);
            page(1);
            fireSortChange();
          },
        },
        {
          label: () => t("sp.sortDesc")(),
          onSelect: () => {
            sorts([{ key, dir: "desc" }]);
            page(1);
            fireSortChange();
          },
        },
        {
          label: () => t("sp.clearSort")(),
          onSelect: () => {
            sorts(sorts().filter((s) => s.key !== key));
            fireSortChange();
          },
        },
        "-",
        {
          label: () => t("sp.pinLeft")(),
          checked: col?.pinned === "left",
          onSelect: () => pinColumn(key, "left"),
        },
        {
          label: () => t("sp.pinRight")(),
          checked: col?.pinned === "right",
          onSelect: () => pinColumn(key, "right"),
        },
        { label: () => t("sp.unpin")(), onSelect: () => pinColumn(key, false) },
        "-",
        { label: () => t("sp.autoSize")(), onSelect: () => autoSizeColumn(key) },
        {
          label: () => t("sp.autoFit")(),
          checked: autofitState(),
          onSelect: () => autofitState(!autofitState()),
        },
        { label: () => t("sp.hideColumn")(), onSelect: () => toggleColumn(key) },
        { label: () => t("sp.moveLeft")(), onSelect: () => moveColumn(key, -1) },
        { label: () => t("sp.moveRight")(), onSelect: () => moveColumn(key, 1) },
      ];
      const hidden = allCols().filter((x) => x.visible === false);
      if (hidden.length) {
        items.push("-", {
          label: () => t("sp.showColumns")(),
          children: hidden.map((hc) => ({
            label: toStr(hc.header ?? hc.key),
            onSelect: () => toggleColumn(hc.key),
          })),
        });
      }
      const gk = groupKeys();
      const isGrouped = gk.includes(key);
      items.push(
        "-",
        isGrouped
          ? { label: () => t("sp.ungroupBy")(), onSelect: () => { groupKeys(gk.filter((k) => k !== key)); collapsed(new Set()); } }
          : { label: () => t("sp.groupBy")(), onSelect: () => { groupKeys([...gk, key]); collapsed(new Set()); } },
        { label: () => t("sp.clearGrouping")(), disabled: gk.length === 0, onSelect: () => { groupKeys([]); collapsed(new Set()); } },
        "-",
        { label: () => t("sp.clearFilters")(), onSelect: clearFilters },
      );
      return items;
    }
    const items: MenuEntry[] = [
      { label: () => t("sp.copy")(), shortcut: "Ctrl+C", onSelect: () => void copySelection() },
      {
        label: () => t("sp.copyWithHeaders")(),
        shortcut: "Ctrl+Shift+C",
        onSelect: () => void copySelection(true),
      },
      { label: () => t("sp.exportCsv")(), onSelect: () => exportCsv("all") },
      { label: () => t("sp.exportXlsx")(), onSelect: () => exportXls("all") },
      { label: () => t("sp.exportSelection")(), onSelect: () => exportCsv("selection") },
    ];
    const leaf = leafRows()[c.leafIndex];
    if (leaf && onRowAction) {
      items.push("-", {
        label: () => t("sp.rowAction")(),
        onSelect: () => onRowAction(leaf.row),
      });
    }
    return items;
  };

  /* ---- header ---------------------------------------------------------- */

  const filterPops = new Map<string, Element>();
  const dtCleanups: (() => void)[] = [];
  dtCleanups.push(effect(syncColWindow));
  const getFilterPop = (col: DataTableColumn<Row>, ft: FilterType): Element => {
    const cached = filterPops.get(col.key);
    if (cached) return cached;
    return untrack(() => {
      const isFiltered = () => !!colFilters()[col.key];
      const open = signal(false);
      const guard = createDismissGuard();
      const trigger = h(
        "button",
        {
          type: "button",
          class: () => cn("sp-dt-filter-btn", isFiltered() && "is-active"),
          title: t("sp.filter"),
          "aria-label": `Filter ${toStr(col.header ?? col.key)}`,
          ondblclick: (e: Event) => e.stopPropagation(),
        },
        FUNNEL(),
      ) as HTMLButtonElement;
      trigger.addEventListener("pointerdown", (e) => e.stopPropagation());
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        if (guard.recent()) return;
        open(!open());
      });
      const panel = h(
        "div",
        { class: "sp-popover sp-dt-filter-pop", role: "dialog", tabindex: "-1" },
        filterPanel(col, ft, () => open(false)),
      ) as HTMLElement;
      const root = h("span", { class: "sp-popup-root" }, trigger) as Element;

      const place = () => {
        const th = (trigger.closest("th") as HTMLElement) ?? trigger;
        const a = th.getBoundingClientRect();
        panel.style.position = "fixed";
        const fw = panel.offsetWidth;
        const fh = panel.offsetHeight;
        const vw = document.documentElement.clientWidth;
        const vh = document.documentElement.clientHeight;
        let x = a.right - fw;
        let y = a.bottom + 6;
        if (y + fh > vh && a.top - fh - 6 > 0) y = a.top - fh - 6;
        const vr = viewportEl?.getBoundingClientRect();
        if (vr) {
          const leftPinnedW =
            leadWidth() +
            visibleCols()
              .filter((c) => c.pinned === "left")
              .reduce((s, c) => s + widthOf(c), 0);
          const rightPinnedW = visibleCols()
            .filter((c) => c.pinned === "right")
            .reduce((s, c) => s + widthOf(c), 0);
          const minX = vr.left + leftPinnedW + 4;
          const maxX = vr.right - rightPinnedW - 4;
          const isPinned = th.classList?.contains("sp-dt-pinned");
          if (!isPinned) {
            if (x < minX) x = a.left; // avoid overlapping left-pinned columns
            if (x < minX) x = minX;
            if (x + fw > maxX) x = a.right - fw;
            if (x + fw > maxX) x = maxX - fw;
            if (x < minX) x = minX;
          } else {
            x = Math.min(Math.max(x, 8), vw - fw - 8);
          }
        }
        x = Math.min(Math.max(x, 8), vw - fw - 8);
        y = Math.min(Math.max(y, 8), vh - fh - 8);
        panel.style.left = `${x}px`;
        panel.style.top = `${y}px`;
      };
      let cleanupPos = () => {};
      const bindPos = () => {
        place();
        requestAnimationFrame(place);
        setTimeout(place, 60);
        const on = () => place();
        document.addEventListener("scroll", on, true);
        window.addEventListener("resize", on);
        cleanupPos = () => {
          document.removeEventListener("scroll", on, true);
          window.removeEventListener("resize", on);
        };
      };

      const disposeFloating = createFloating({
        open: () => open(),
        onClose: () => open(false),
        onOutside: () => {
          guard.mark();
          open(false);
        },
        content: panel,
        guard,
      });

      const disposePosEffect = effect(() => {
        if (open()) bindPos();
        else {
          cleanupPos();
          cleanupPos = () => {};
        }
      });

      dtCleanups.push(() => {
        disposePosEffect();
        cleanupPos();
        disposeFloating();
      });
      filterPops.set(col.key, root);
      return root;
    });
  };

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
          if ((e.target as HTMLElement)?.closest?.(".sp-dt-filter-btn, .sp-dt-resize"))
            return;
          e.preventDefault();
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
        ft ? getFilterPop(col, ft) : null,
        h("span", {
          class: "sp-dt-resize",
          title: t("sp.dragToResize"),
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

  const filterPanel = (
    col: DataTableColumn<Row>,
    ft: FilterType,
    close: () => void,
  ): Element => {
    const key = col.key;
    const cur = () => colFilters()[key];
    const controlSize = size === "default" ? undefined : size;
    const actionSize = size === "lg" ? "lg" : "sm";
    const controls: Child[] = [];
    if (ft === "select") {
      const opts = getFilterOptions(col);
      controls.push(
        Select({
          size: controlSize,
          items: [{ value: "", label: t("sp.all")() }, ...opts],
          value: () => cur()?.value ?? "",
          onValueChange: (v: string) =>
            setFilter(key, { value: v }, "select"),
          placeholder: () => t("sp.all")(),
          class: "sp-dt-filter-control",
        } as any),
      );
    } else if (ft === "number") {
      controls.push(
        h("div", { class: "sp-dt-filter-row" }, [
          h("label", { class: "sp-dt-filter-field" }, [
            h("span", { class: "sp-dt-filter-label" }, t("sp.min")),
            Input({
              size: controlSize,
              class: "sp-dt-filter-control",
              type: "number",
              placeholder: () => t("sp.min")(),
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
            h("span", { class: "sp-dt-filter-label" }, t("sp.max")),
            Input({
              size: controlSize,
              class: "sp-dt-filter-control",
              type: "number",
              placeholder: () => t("sp.max")(),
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
          h("span", { class: "sp-dt-filter-label" }, t("sp.range")),
          DatePickerRange({
            size: controlSize,
            class: "sp-dt-filter-control",
            placeholder: () => t("sp.selectRange")(),
            value: () => {
              const c = cur();
              const from = parseIso(c?.value);
              const to = parseIso(c?.value2);
              return from || to ? { from, to } : null;
            },
            onValueChange: (r: { from: Date | null; to: Date | null }) =>
              setFilter(
                key,
                {
                  value: r.from ? isoDate(r.from) : "",
                  value2: r.to ? isoDate(r.to) : "",
                },
                "date",
              ),
          } as any),
        ]),
      );
    } else {
      controls.push(
        Input({
          size: controlSize,
          class: "sp-dt-filter-control",
          type: "text",
          placeholder: () => t("sp.contains")(),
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
            size: actionSize,
            variant: "ghost",
            onclick: () => clearFilter(key),
          },
          t("sp.clear"),
        ),
      ),
    );
    return h("div", { class: "sp-dt-filter-panel" }, [
      h("div", { class: "sp-dt-filter-head" }, [
        h(
          "div",
          { class: "sp-dt-filter-title" },
          typeof col.header === "string" ? col.header : col.key,
        ),
        h(
          "button",
          {
            type: "button",
            class: "sp-dt-filter-close",
            "aria-label": t("sp.closeFilter"),
            title: t("sp.close"),
            onclick: close,
          },
          "×",
        ),
      ]),
      ...controls,
    ]);
  };

  /* ---- body ------------------------------------------------------------ */

  const cellContent = (col: DataTableColumn<Row>, row: Row): Child =>
    (col.cell ? col.cell(row) : (getVal(row, col.key) as any)) ?? "";

  const bodyRows = () => {
    const w = windowed();
    const cs = visibleCols();
    const cw = colWindowState();
    const out: Child[] = [];
    const colCount = cs.length + (select ? 1 : 0);
    const spacerCell = (count: number) =>
      count > 0
        ? h("td", {
            class: "sp-dt-td sp-dt-vspacer",
            colspan: String(count),
            "aria-hidden": "true",
          })
        : null;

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
      // Row-level semantic style: applied to every <td> of the row (the <td>
      // paints its own opaque background, so a <tr> background would be hidden).
      // Cell-level cellStyle is appended after it and wins on conflicts.
      const rowCss = userRowStyle(row);
      const canRowDrag = rowDragEnabled();
      const rowDropDnd = canRowDrag
        ? createDnd({
            id: String(rowId),
            canDrag: false,
            canDrop: true,
            onDragChange: (v) => rowDragId(v ? String(rowId) : null),
            onDrop: (move) => {
              if (!props.onRowReorder) return;
              const list = getRows();
              const fromIndex = list.findIndex((r, i) => String(keyOf(r, i)) === move.fromId);
              const toBase = list.findIndex((r, i) => String(keyOf(r, i)) === move.toId);
              if (fromIndex < 0 || toBase < 0) return;
              let toIndex = move.position === "before" ? toBase : toBase + 1;
              if (fromIndex < toIndex) toIndex -= 1;
              if (fromIndex !== toIndex) props.onRowReorder(fromIndex, toIndex);
            },
          })
        : undefined;
      const rowDragHandleDnd = canRowDrag
        ? createDnd({
            id: String(rowId),
            canDrag: true,
            canDrop: false,
            onDragChange: (v) => rowDragId(v ? String(rowId) : null),
          })
        : undefined;
      const cells: Child[] = [];

      if (canRowDrag) {
        cells.push(
          h(
            "td",
            {
              class: "sp-dt-td sp-dt-lead sp-dt-drag-handle",
              style: () => leadBodyStyle(dragLeadIdx()) + rowCss,
              ...(rowDragHandleDnd ?? {}),
            },
            h("span", { class: "sp-dt-grip", "aria-hidden": "true" }, "⠿"),
          ),
        );
      }
      if (select) {
        cells.push(
          h(
            "td",
            { class: "sp-dt-td sp-dt-lead", style: () => leadBodyStyle(selectLeadIdx()) + rowCss },
            Checkbox({
              checked: rowSelected,
              onCheckedChange: (v: boolean) => toggleRow(rowId, v),
              "aria-label": t("sp.selectRow"),
            } as any),
          ),
        );
      }

      const appendCol = ({ col, ci }: ColEntry) => {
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
                  col.cellClass?.(row, getVal(row, col.key)),
                ),
              style: () => bodyStyle(col, ci) + rowCss + userCellStyle(col, row),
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
      };

      cw.left.forEach(appendCol);
      if (cw.skipBefore > 0) cells.push(spacerCell(cw.skipBefore));
      cw.mid.forEach(appendCol);
      if (cw.skipAfter > 0) cells.push(spacerCell(cw.skipAfter));
      cw.right.forEach(appendCol);


      out.push(
        h(
          "tr",
          {
            class: () =>
              cn(
                "sp-dt-row",
                rowSelected() && "is-row-selected",
                rowDragId() === String(rowId) && "is-dragging",
                props.rowClass?.(row),
              ),
            "aria-selected": () => (rowSelected() ? "true" : undefined),
            "data-leaf-index": String(leafIndex),
            "data-row-index": String(node.rowIndex),
            ...(rowDropDnd ?? {}),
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

    if (mode === "pagination" && height != null && w.items.length > 0) {
      const rowsOnPage = w.items.filter((n) => n.kind === "row").length;
      const missing = Math.max(0, pageSize - rowsOnPage);
      if (missing > 0) {
        out.push(
          h(
            "tr",
            { class: "sp-dt-spacer sp-dt-spacer--fill", "aria-hidden": "true" },
            h("td", {
              colspan: String(colCount),
              style: `height:${missing * rowH}px;padding:0;border:0;`,
            }),
          ),
        );
      }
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
            isLoading() ? t("sp.loading")() : ((empty as any) ?? t("sp.noResults")()),
          ),
        ),
      );
    }
    return out;
  };

  /* ---- header rows ----------------------------------------------------- */

  const headerRow = () => {
    const out: Child[] = [];
    if (rowDragEnabled()) {
      out.push(
        h("th", {
          class: "sp-dt-th sp-dt-lead sp-dt-drag-lead",
          style: () => leadHeadStyle(dragLeadIdx()),
          scope: "col",
          "aria-label": "Drag",
        }),
      );
    }
    if (select) {
      out.push(
        h(
          "th",
          {
            class: "sp-dt-th sp-dt-lead",
            style: () => leadHeadStyle(selectLeadIdx()),
            scope: "col",
          },
          select === "multiple"
            ? Checkbox({
                checked: allRowsSelected,
                indeterminate: someRowsSelected,
                onCheckedChange: (v: boolean) => selectAllRows(v),
                "aria-label": t("sp.selectAllRows"),
              } as any)
            : null,
        ),
      );
    }
    visibleCols().forEach((col, ci) => out.push(headerCell(col, ci)));
    return out;
  };



  /* ---- chrome ---------------------------------------------------------- */

  const selectedRowEntries = () => {
    const sel = selectedRows();
    if (sel.size === 0) return [] as { row: Row; rowIndex: number }[];
    const out: { row: Row; rowIndex: number }[] = [];
    getRows().forEach((row, rowIndex) => {
      if (sel.has(keyOf(row, rowIndex))) out.push({ row, rowIndex });
    });
    return out;
  };

  const singleSelectedCell = () => {
    const a = anchor();
    const f = focus();
    if (!a || !f || a.r !== f.r || a.c !== f.c) return null;
    const leaf = leafRows()[a.r];
    if (!leaf) return null;
    const col = visibleCols()[a.c];
    if (!col) return null;
    return { row: leaf.row, rowIndex: leaf.rowIndex, colKey: col.key, value: getVal(leaf.row, col.key) };
  };

  const copySelectedCell = async () => {
    const cell = singleSelectedCell();
    if (!cell) return;
    const text = toStr(cell.value);
    try { await navigator.clipboard?.writeText(text); } catch {}
    props.onDuplicate?.(cell.value, cell.row, cell.colKey);
  };

  const iconBtn = (opts: { name: string; label: () => string; onClick: () => void; danger?: boolean }) => {
    const btn = Button(
      {
        variant: "ghost",
        size: "icon",
        class: opts.danger ? "sp-dt-action-danger" : undefined,
        style: opts.danger ? "color: var(--error);" : undefined,
        onclick: opts.onClick,
        "aria-label": opts.label,
      },
      Icon({ name: opts.name, size: 16 }),
    );
    return Tooltip({ trigger: btn, children: opts.label, side: "bottom" });
  };

  const actionsBar = h("div", { class: "sp-dt-actions" }, [
    h("div", { class: "sp-dt-actions-left" }, [
      () => {
        const rowsSel = selectedRowEntries();
        return props.onAdd && rowsSel.length === 0
          ? iconBtn({ name: "plus", label: t("sp.add"), onClick: () => props.onAdd?.() })
          : null;
      },
      () => {
        const rowsSel = selectedRowEntries();
        return rowsSel.length === 1 && props.onEdit
          ? iconBtn({ name: "pencil", label: t("sp.edit"), onClick: () => props.onEdit?.(rowsSel[0]!.row, rowsSel[0]!.rowIndex) })
          : null;
      },
      () => singleSelectedCell() && props.onDuplicate
        ? iconBtn({ name: "copy", label: t("sp.copy"), onClick: copySelectedCell })
        : null,
      () => {
        const rowsSel = selectedRowEntries();
        return rowsSel.length >= 1 && props.onDelete
          ? iconBtn({ name: "trash-2", label: t("sp.delete"), onClick: () => props.onDelete?.(rowsSel.map(r => r.row), rowsSel.map(r => r.rowIndex)), danger: true })
          : null;
      },
    ]),
    h("div", { class: "sp-dt-actions-right" }, [
      Input({
        class: "sp-dt-global-filter",
        type: "text",
        size: size === "default" ? undefined : size,
        placeholder: () => filterPlaceholder ?? t("sp.search")(),
        value: () => globalQuery(),
        oninput: (e: Event) => {
          globalQuery((e.target as HTMLInputElement).value);
          page(1);
          fireFilterChange();
        },
      } as any),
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
        height != null
          ? `height:${typeof height === "number" ? `${height}px` : height};`
          : undefined,
      tabindex: cellSelection ? "0" : undefined,
      role: "grid",
      "aria-rowcount": () => String(leafCount()),
      "aria-colcount": () => String(visibleCols().length),
      "aria-multiselectable": () => (cellSelection ? "true" : undefined),
      onscroll: (e: Event) => {
        const el = e.currentTarget as HTMLElement;
        scrollTop(el.scrollTop);
        scrollLeft(el.scrollLeft);
      },
      onkeydown: onKeyDown,
    },
    table,
  ) as HTMLElement;
  viewportEl = viewport;

  const rangeStats = (): string | null => {
    const a = anchor();
    const f = focus();
    if (!a || !f) return null;
    const r1 = Math.min(a.r, f.r);
    const r2 = Math.max(a.r, f.r);
    const c1 = Math.min(a.c, f.c);
    const c2 = Math.max(a.c, f.c);
    if (r1 === r2 && c1 === c2) return null;
    const cols = visibleCols();
    const leaves = leafRows();
    // leafRows() is ordered by leafIndex 0..n-1 (assigned in view()), so direct indexing is safe.
    const nums: number[] = [];
    for (let r = r1; r <= r2; r++) {
      const leaf = leaves[r];
      if (!leaf) continue;
      for (let c = c1; c <= c2; c++) {
        const col = cols[c];
        if (!col) continue;
        const v = col.sortValue
          ? col.sortValue(leaf.row)
          : getVal(leaf.row, col.key);
        const n =
          typeof v === "number"
            ? v
            : typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))
              ? Number(v)
              : NaN;
        if (Number.isFinite(n)) nums.push(n);
      }
    }
    if (!nums.length) return null;
    const sum = nums.reduce((s, n) => s + n, 0);
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const avg = sum / nums.length;
    const fmt = (n: number) =>
      Number.isInteger(n)
        ? n.toLocaleString()
        : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return `${t("sp.min")()}: ${fmt(min)} · ${t("sp.max")()}: ${fmt(max)} · ${t("sp.avg")()}: ${fmt(avg)} · ${t("sp.sum")()}: ${fmt(sum)} · ${t("sp.count")()}: ${nums.length}`;
  };

  const footerBar = h("div", { class: "sp-dt-footer" }, [
    h("span", { class: "sp-dt-footer-left" }, () => {
      const parts: string[] = [];
      parts.push(`${leafCount()} rows`);
      const sel = selectedRows().size;
      if (sel) parts.push(`${sel} selected`);
      const a = anchor();
      const f = focus();
      if (a && f) {
        const rN = Math.abs(a.r - f.r) + 1;
        const cN = Math.abs(a.c - f.c) + 1;
        parts.push(`Range ${rN}×${cN}`);
      }
      const stats = rangeStats();
      if (stats) parts.push(stats);
      return parts.join(" · ");
    }),
    mode === "pagination"
      ? h("div", { class: "sp-dt-footer-right" }, () =>
          Pagination({
            size: size === "default" ? undefined : size,
            page: () => page(),
            pageCount: () => totalPages(),
            onPageChange: (p: number) => page(p),
          }),
        )
      : null,
  ]);


  const shell = h("div", { class: "sp-dt-shell" }, [
    ContextMenu({
      trigger: viewport,
      items: () => menuItems(),
    }),
  ]);

  const root = h(
    "div",
    { ...rest, class: mergeClass("sp-data-table sp-dt", cls) },
    [actionsBar, shell, footerBar],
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

  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(
    ...dtCleanups,
  );
  return root;
}

export const DataGrid = DataTable;
