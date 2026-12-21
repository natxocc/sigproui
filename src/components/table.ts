import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";

export interface TableColumn<Row = Record<string, unknown>> {
  /** Property of the row used by default, also used as React-like key. */
  key: string;
  header: Child;
  /** Custom cell renderer. Defaults to `row[key]`. */
  cell?: (row: Row) => Child;
  align?: "left" | "center" | "right";
  class?: string;
}

export interface TableProps<Row = Record<string, unknown>> {
  columns: TableColumn<Row>[];
  rows: Row[];
  caption?: Child;
  /** Shown when `rows` is empty. */
  empty?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Table — data-driven table with typed columns and custom cells. */
export function Table<Row = Record<string, unknown>>(
  props: TableProps<Row>,
): Element {
  const {
    columns,
    rows,
    caption,
    empty,
    class: cls,
    ...rest
  } = props;

  return h(
    "div",
    { ...rest, class: mergeClass("sp-table-wrapper", cls) },
    h("table", { class: "sp-table" }, [
      caption ? h("caption", { class: "sp-table-caption" }, caption) : null,
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          columns.map((col) =>
            h(
              "th",
              {
                class: cn(
                  col.class,
                  col.align && `sp-table--${col.align}`,
                ),
                scope: "col",
              },
              col.header,
            ),
          ),
        ),
      ),
      h(
        "tbody",
        {},
        rows.length === 0
          ? h(
              "tr",
              {},
              h(
                "td",
                { class: "sp-table-empty", colspan: String(columns.length) },
                empty ?? t("sp.noResults"),
              ),
            )
          : rows.map((row) =>
              h(
                "tr",
                {},
                columns.map((col) =>
                  h(
                    "td",
                    {
                      class: cn(
                        col.class,
                        col.align && `sp-table--${col.align}`,
                      ),
                    },
                    col.cell ? col.cell(row) : ((row as Record<string, unknown>)[col.key] as Child),
                  ),
                ),
              ),
            ),
      ),
    ]),
  );
}
