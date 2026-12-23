import type { ComponentPage } from "./page.ts";

export const exportPage: ComponentPage = {
  id: "helpers-export",
  title: "Export",
  description:
    "Dependency-free .xlsx writer for tabular data (also used by DataTable export). Works in the browser and Bun/Node; numbers, booleans and Dates become typed cells, everything else is an inline string.",
  demos: [
    {
      id: "xlsx",
      label: "Download XLSX",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, downloadXlsx } from "sigproui";

const rows = signal([
    { name: "Ana", age: 30, active: true },
    { name: "Leo", age: 25, active: false },
  ]);

return div({ class: "flex flex-col gap-3 items-start" }, [
  Button({
    size: "sm",
    onclick: () => downloadXlsx("people.xlsx", {
      sheetName: "People",
      columns: [
        { key: "name", header: "Name" },
        { key: "age", header: "Age" },
        { key: "active", header: "Active" },
      ],
      rows: rows(),
    }),
  }, "Download people.xlsx"),
  p({ class: "demo-desc" }, "Uses buildXlsx() internally to create a real Office Open XML workbook."),
]);`,
    },
  ],
  props: [
    {
      name: "buildXlsx(opts?)",
      type: "(opts?: XlsxOptions) => Uint8Array",
      description:
        "Builds the .xlsx bytes. XlsxOptions: columns (string keys or { key, header, cellStyle }), rows (objects or arrays), sheetName (default \"Sheet1\"). Columns are inferred from the first row's keys when omitted.",
    },
    {
      name: "downloadXlsx(filename, opts?)",
      type: "(filename: string, opts?: XlsxOptions) => void",
      description: "Builds the workbook and triggers a browser download with the given filename.",
    },
    {
      name: "XlsxCellStyle",
      type: "{ background?: string; color?: string; bold?: boolean; italic?: boolean }",
      description: "Optional per-cell style returned by a column's cellStyle(row, value); colors become real Excel fills/fonts.",
    },
  ],
};
