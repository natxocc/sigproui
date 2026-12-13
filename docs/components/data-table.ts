import { Badge, DataTable } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const team = [
  { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
  { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
  { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
  { name: "Linus Torvalds", email: "linus@kernel.org", role: "Editor", active: true },
  { name: "Margaret Hamilton", email: "margaret@apollo.nasa", role: "Admin", active: true },
  { name: "Barbara Liskov", email: "barbara@mit.edu", role: "Viewer", active: false },
];

export const dataTablePage: ComponentPage = {
  id: "data-table",
  title: "DataTable",
  description: "Table with filtering, column sorting, and pagination.",
  examples: [
    {
      title: "Team",
      code: `DataTable({
  columns: [
    { key: "name", header: "Name", sortable: true },
    { key: "email", header: "Email", sortable: true },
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
  rows: team,
  filterKey: "name",
  pageSize: 4,
})`,
      element: DataTable({
        columns: [
          { key: "name", header: "Name", sortable: true },
          { key: "email", header: "Email", sortable: true },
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
        ],
        rows: team,
        filterKey: "name",
        pageSize: 4,
      }),
    },
  ],
  options: [
    {
      name: "columns",
      type: "DataTableColumn[]",
      description: "Key, header, sortable, and custom cell.",
    },
    {
      name: "rows",
      type: "Row[]",
      description: "Table data.",
    },
    {
      name: "filterKey",
      type: "string",
      description: "Column the text filter searches in.",
    },
    {
      name: "pageSize",
      type: "number",
      description: "Rows per page.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
