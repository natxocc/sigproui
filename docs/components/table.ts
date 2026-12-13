import { Badge, Table } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const people = [
  { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
  { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
  { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
];

const columns = [
  { key: "name", header: "Name" },
  { key: "email", header: "Email" },
  { key: "role", header: "Role" },
  {
    key: "active",
    header: "Status",
    cell: (row: Record<string, unknown>) =>
      Badge(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Active" : "Inactive",
      ),
  },
];

export const tablePage: ComponentPage = {
  id: "table",
  title: "Table",
  description: "Data-driven table with typed columns and custom cells.",
  examples: [
    {
      title: "With custom cells",
      code: `Table({
  columns: [
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    { key: "role", header: "Role" },
    {
      key: "active",
      header: "Status",
      cell: (row) => Badge(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Active" : "Inactive",
      ),
    },
  ],
  rows: people,
})`,
      element: Table({ columns, rows: people }),
    },
    {
      title: "Empty",
      code: `Table({
  columns: [{ key: "name", header: "Name" }],
  rows: [],
  empty: "No results.",
})`,
      element: Table({
        columns: [{ key: "name", header: "Name" }],
        rows: [],
        empty: "No results.",
      }),
    },
  ],
  options: [
    {
      name: "columns",
      type: "TableColumn<Row>[]",
      description: "Key, header, alignment and custom cell.",
    },
    {
      name: "rows",
      type: "Row[]",
      description: "Data for each row.",
    },
    {
      name: "caption",
      type: "Child",
      description: "Accessible title of the table.",
    },
    {
      name: "empty",
      type: "Child",
      description: "Content when there are no rows.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; merged with the internal ones.",
    },
  ],
};
