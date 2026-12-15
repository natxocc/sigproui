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

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: Child;
  cell?: (row: Row) => Child;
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
