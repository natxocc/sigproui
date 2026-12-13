import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { Input } from "./input.ts";
import { Pagination } from "./pagination.ts";
import { Table, type TableColumn } from "./table.ts";

export interface DataTableColumn<Row> extends TableColumn<Row> {
  sortable?: boolean;
  /** Value used for sorting (defaults to `row[key]`). */
  sortValue?: (row: Row) => string | number;
}

export interface DataTableProps<Row = Record<string, unknown>> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  /** Property searched by the filter box (default "name"). */
  filterKey?: string;
  filterPlaceholder?: string;
  /** Enables pagination with this page size. */
  pageSize?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * DataTable — Table with text filtering, column sorting and optional paging.
 */
export function DataTable<Row = Record<string, unknown>>(
  props: DataTableProps<Row>,
): Element {
  const {
    columns,
    rows,
    filterKey = "name",
    filterPlaceholder = "Filtrar…",
    pageSize,
    class: cls,
    ...rest
  } = props;

  const query = signal("");
  const sortKey = signal<string | null>(null);
  const sortDir = signal<"asc" | "desc">("asc");
  const page = signal(1);

  const filtered = (): Row[] => {
    const q = query().trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      String((row as Record<string, unknown>)[filterKey] ?? "")
        .toLowerCase()
        .includes(q),
    );
  };

  const sorted = (): Row[] => {
    const key = sortKey();
    if (!key) return filtered();
    const column = columns.find((c) => c.key === key);
    const valueOf = (row: Row): string | number =>
      column?.sortValue
        ? column.sortValue(row)
        : ((row as Record<string, unknown>)[key] as string | number);
    const dir = sortDir() === "asc" ? 1 : -1;
    return [...filtered()].sort((a, b) => {
      const av = valueOf(a);
      const bv = valueOf(b);
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  };

  const totalPages = (): number =>
    pageSize ? Math.max(1, Math.ceil(sorted().length / pageSize)) : 1;

  const pageRows = (): Row[] => {
    if (!pageSize) return sorted();
    const current = Math.min(page(), totalPages());
    return sorted().slice((current - 1) * pageSize, current * pageSize);
  };

  const headerFor = (column: DataTableColumn<Row>): TableColumn<Row>["header"] => {
    if (!column.sortable) return column.header;
    const active = sortKey() === column.key;
    return h(
      "button",
      {
        type: "button",
        class: "sp-data-table-sort",
        onclick: () => {
          if (active) {
            sortDir(sortDir() === "asc" ? "desc" : "asc");
          } else {
            sortKey(column.key);
            sortDir("asc");
          }
          page(1);
        },
      },
      [
        column.header,
        h(
          "span",
          { class: active ? "sp-data-table-arrow is-active" : "sp-data-table-arrow" },
          active ? (sortDir() === "asc" ? "↑" : "↓") : "↕",
        ),
      ],
    );
  };

  const renderTable = (): Element =>
    Table({
      columns: columns.map((column) => ({
        ...column,
        header: headerFor(column),
      })),
      rows: pageRows(),
      empty: "Sin resultados.",
    });

  return h("div", { ...rest, class: mergeClass("sp-data-table", cls) }, [
    h(
      "div",
      { class: "sp-data-table-toolbar" },
      Input({
        type: "search",
        placeholder: filterPlaceholder,
        "aria-label": filterPlaceholder,
        oninput: (e: Event) => {
          query((e.target as HTMLInputElement).value);
          page(1);
        },
      }),
    ),
    h("div", { class: "sp-data-table-body" }, renderTable),
    pageSize
      ? h(
          "div",
          { class: "sp-data-table-footer" },
          () =>
            Pagination({
              page,
              pageCount: totalPages(),
              onPageChange: (p) => page(p),
            }),
        )
      : null,
  ]);
}
