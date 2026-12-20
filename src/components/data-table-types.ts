import type { Child, PropValue } from "sigpro";

export type DataTableSize = "sm" | "default" | "lg";
export type DataTableMode = "virtual" | "pagination";
export type DataTableSelect = "single" | "multiple" | false;
export type SortDir = "asc" | "desc";
export type FilterType = "text" | "number" | "date" | "select";

export interface DataTableFilterOption {
  value: string;
  label: string;
}

/** Semantic per-cell style. Applied to the <td> in the UI and mapped to real
 * Excel fills/fonts when exporting XLSX, so table and file stay in sync. */
export interface DataTableCellStyle {
  /** Cell background, e.g. "#fecaca" or "FFCACA". */
  background?: string;
  /** Text color, same formats as `background`. */
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

/** Semantic per-row style. Applied to every cell of the row in the UI
 * (row-level; not forwarded to XLSX export). */
export interface DataTableRowStyle {
  background?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: Child;
  cell?: (row: Row) => Child;
  /** Per-cell semantic style (background/color/bold/italic). Evaluated per
   * rendered row; cheap pure functions recommended. */
  cellStyle?: (row: Row, value: unknown) => DataTableCellStyle | undefined;
  /** Extra CSS class for the <td>, e.g. your own stylesheet hooks. */
  cellClass?: (row: Row, value: unknown) => string | undefined;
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

/** Payload emitted by `onFilterChange` when the global or a column filter changes. */
export interface DataTableFilterChange<Row = Record<string, unknown>> {
  /** Current text of the global filter box. */
  global: string;
  /** Active per-column filters (key -> filter). */
  columns: Record<string, DataTableFilter>;
  /** Rows passing all filters, in the current sort order. Same object references as `rows`. */
  rows: Row[];
  /** Original indexes (in the source `rows` array) of those rows. */
  rowIndexes: number[];
}

/** Payload emitted by `onSortChange` when sorting changes (header click, context menu, reset). */
export interface DataTableSortChange<Row = Record<string, unknown>> {
  /** Current sort state (multi-column order with Shift+click). */
  sorts: DataTableSort[];
  /** Rows passing all filters, in this sort order. Same object references as `rows`. */
  rows: Row[];
  /** Original indexes (in the source `rows` array) of those rows. */
  rowIndexes: number[];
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
  rows: Row[] | (() => Row[]);
  /** Per-row semantic style, applied to every cell of the row. Evaluated per
   * rendered row; `cellStyle` wins on conflicts. UI only (not exported). */
  rowStyle?: (row: Row) => DataTableRowStyle | undefined;
  /** Extra CSS class for the <tr>, e.g. your own stylesheet hooks. UI only. */
  rowClass?: (row: Row) => string | undefined;
  /** Enables native drag-and-drop row reordering on flat rows. */
  rowDraggable?: boolean;
  /** Called when a row is dropped at a new position (source row indexes). */
  onRowReorder?: (fromIndex: number, toIndex: number) => void;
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
  onAdd?: () => void;
  onEdit?: (row: Row, rowIndex: number) => void;
  onDelete?: (rows: Row[], rowIndexes: number[]) => void;
  /** Called when duplicate/copy action is triggered for a single selected cell. */
  onDuplicate?: (value: unknown, row: Row, colKey: string) => void;
  /** Fires when the global or a column filter changes (includes filtered rows). */
  onFilterChange?: (state: DataTableFilterChange<Row>) => void;
  /** Fires when sorting changes (includes rows in the current sort order). */
  onSortChange?: (state: DataTableSortChange<Row>) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}
