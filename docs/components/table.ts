import type { ComponentPage } from "../page.ts";

const rowsCode = `const rows = [
  { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
  { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
  { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
];`;

export const tablePage: ComponentPage = {
  id: "table",
  title: "Table",
  description: "Data-driven table with typed columns and custom cells.",
  demos: [
    {
      id: "custom",
      label: "Custom cells",
      code: `// import { Table, Tag } from "sigproui";

${rowsCode}

return Table({
  columns: [
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    { key: "role", header: "Role" },
    {
      key: "active",
      header: "Status",
      cell: (row) => Tag(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Active" : "Inactive",
      ),
    },
  ],
  rows,
});`,
    },
    {
      id: "caption",
      label: "Caption & alignment",
      code: `// import { Table } from "sigproui";

${rowsCode}

return Table({
  caption: "Team members",
  columns: [
    { key: "name", header: "Name" },
    { key: "role", header: "Role", align: "right" },
  ],
  rows,
});`,
    },
    {
      id: "empty",
      label: "Empty",
      code: `// import { Table } from "sigproui";

return Table({
  columns: [{ key: "name", header: "Name" }],
  rows: [],
  empty: "No results.",
});`,
    },
  ],
  props: [
    { name: "columns", type: "TableColumn<Row>[]", description: "Key, header, alignment and custom cell." },
    { name: "rows", type: "Row[]", description: "Data for each row." },
    { name: "caption", type: "Child", description: "Accessible title of the table." },
    { name: "empty", type: "Child", description: "Content when there are no rows." },
  ],
};
