import { signal } from "sigpro";
import {
  Badge,
  Button,
  DataTable,
  Winbox,
  toast,
  type DataTableColumn,
} from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";
import { div, p, pre, span } from "../dom.ts";

type Person = {
  id: number;
  name: string;
  email: string;
  role: string;
  team: string;
  age: number;
  salary: number;
  status: "active" | "inactive" | "pending";
  joined: string;
};

const roles = ["Admin", "Editor", "Viewer", "Manager"];
const teams = ["Platform", "Design", "Data", "Ops"];
const statuses: Person["status"][] = ["active", "inactive", "pending"];
const names = [
  "Ada Lovelace", "Alan Turing", "Grace Hopper", "Linus Torvalds", "Margaret Hamilton",
  "Barbara Liskov", "Donald Knuth", "Edsger Dijkstra", "Ken Thompson", "Dennis Ritchie",
  "Bjarne Stroustrup", "Guido van Rossum", "James Gosling", "Brendan Eich", "Hedy Lamarr",
  "Katherine Johnson", "John von Neumann", "Niklaus Wirth", "Tony Hoare", "Leslie Lamport",
];

const rows: Person[] = Array.from({ length: 200 }, (_, i) => {
  const name = names[i % names.length] + (i >= names.length ? ` ${Math.floor(i / names.length) + 1}` : "");
  return {
    id: i + 1,
    name,
    email: name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/\.$/, "") + "@example.com",
    role: roles[Math.floor(i / 4) % roles.length]!,
    team: teams[i % teams.length]!,
    age: 22 + ((i * 7) % 38),
    salary: 45000 + ((i * 3250) % 90000),
    status: statuses[i % statuses.length]!,
    joined: `20${10 + (i % 15)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
  };
});

const statusBadge = (s: Person["status"]) =>
  Badge({ variant: s === "active" ? "default" : s === "pending" ? "secondary" : "outline" }, s);

const editOpen = signal(false);
const editing = signal<Person | null>(null);
const selectionJson = signal("Drag across cells (or use the checkboxes) to see the selection data.");

const sum = (list: Person[], key: "salary" | "age") =>
  list.reduce((total, row) => total + row[key], 0);

const columns: DataTableColumn<Person>[] = [
  { key: "id", header: "ID", width: 64, sortable: true, filter: "number" },
  { key: "name", header: "Name", width: 180, sortable: true, filter: "text" },
  { key: "email", header: "Email", width: 230, sortable: true, filter: "text" },
  {
    key: "team",
    header: "Team",
    width: 110,
    sortable: true,
    filter: { type: "select", options: teams.map((t) => ({ value: t, label: t })) },
  },
  {
    key: "role",
    header: "Role",
    width: 110,
    sortable: true,
    filter: { type: "select", options: roles.map((r) => ({ value: r, label: r })) },
  },
  {
    key: "age",
    header: "Age",
    width: 80,
    sortable: true,
    align: "right",
    filter: "number",
    footer: (list) => (list.length ? `avg ${Math.round(sum(list, "age") / list.length)}` : ""),
  },
  {
    key: "salary",
    header: "Salary",
    width: 120,
    sortable: true,
    align: "right",
    filter: "number",
    cell: (r) => "$" + r.salary.toLocaleString(),
    footer: (list) => "$" + sum(list, "salary").toLocaleString(),
  },
  {
    key: "status",
    header: "Status",
    width: 105,
    sortable: true,
    filter: { type: "select", options: statuses.map((s) => ({ value: s, label: s })) },
    cell: (r) => statusBadge(r.status),
  },
  { key: "joined", header: "Joined", width: 120, sortable: true, filter: "date" },
];

const sizes = (["sm", "default", "lg"] as const).map((size) =>
  div({ class: "grid gap-1" }, [
    p({ class: "text-xs text-muted-foreground" }, `size: "${size}"`),
    DataTable<Person>({
      columns: columns.slice(0, 5),
      rows: rows.slice(0, 6),
      rowKey: (r) => r.id,
      size,
      mode: "pagination",
      pageSize: 6,
      pin: ["name"],
      autofit: true,
    }),
  ]),
);

const editWindow = Winbox({
  open: editOpen,
  onOpenChange: (v) => editOpen(v),
  title: () => (editing() ? `Edit: ${editing()!.name}` : "Edit"),
}, () => {
  const row = editing();
  if (!row) return p("No row selected.");
  return div({ class: "grid gap-2" }, [
    p({}, [span({ style: "font-weight:600" }, "Name: "), row.name]),
    p({}, [span({ style: "font-weight:600" }, "Email: "), row.email]),
    p({}, [span({ style: "font-weight:600" }, "Team: "), row.team]),
    p({}, [span({ style: "font-weight:600" }, "Role: "), row.role]),
    Button(
      {
        size: "sm",
        onclick: () => {
          toast({ title: "Saved", description: row.name });
          editOpen(false);
        },
      },
      "Close",
    ),
  ]);
});

export const dataTablePage: ComponentPage = {
  id: "data-table",
  title: "DataTable",
  description:
    "Virtualized data grid: Excel-like cell selection by default, optional checkbox selection, sorting (Shift for multi-column), filter popovers built with sigproui controls, configurable pinned columns, autofit, multilevel grouping tree, fixed header and footer, keyboard navigation and CSV export.",
  examples: [
    {
      title: "Row sizes",
      description:
        "Fixed row height with size sm, default or lg. Columns autofit the available width.",
      code: `DataTable({
  columns,
  rows,
  size: "sm",        // "default" | "lg"
  pin: ["name"],
  autofit: true,
  mode: "pagination",
  pageSize: 6,
})`,
      element: div({ class: "grid gap-5" }, sizes),
    },
    {
      title: "Virtual mode, grouping, pinned columns and checkbox selection",
      description:
        "Cell range selection is always available (drag to select a rectangle). `select: \"multiple\"` adds the checkbox column; `pin` keeps the name column visible while scrolling horizontally. The footer shows per-column aggregates.",
      code: `DataTable({
  columns,
  rows,
  rowKey: (r) => r.id,
  mode: "virtual",
  height: 420,
  autofit: false,
  pin: ["name"],
  select: "multiple",
  groupBy: ["team", "role"],
  onSelectionChange: (s) => show(s),
  onRowAction: (row) => openEdit(row),
})`,
      element: div({ class: "grid gap-3" }, [
        DataTable<Person>({
          columns,
          rows,
          rowKey: (r) => r.id,
          mode: "virtual",
          height: 420,
          autofit: false,
          pin: ["name"],
          select: "multiple",
          groupBy: ["team", "role"],
          onSelectionChange: (s) => {
            selectionJson(
              JSON.stringify(
                {
                  rowIndexes: s.rowIndexes,
                  columns: s.columns,
                  range: s.range,
                  count: s.count,
                  cells: s.cells.slice(0, 8).map((c) => ({ key: c.key, value: c.value })),
                },
                null,
                2,
              ),
            );
          },
          onRowAction: (row) => {
            editing(row);
            editOpen(true);
          },
        }),
        editWindow,
        pre({ class: "demo-json" }, () => selectionJson()),
      ]),
    },
    {
      title: "Pagination and single selection",
      description:
        "Pagination counts leaf rows; group headers appear only for the rows on the current page. `select: \"single\"` keeps one checkbox active at a time.",
      code: `DataTable({
  columns,
  rows: rows.slice(0, 60),
  mode: "pagination",
  pageSize: 8,
  select: "single",
  pin: ["name"],
  autofit: false,
})`,
      element: DataTable<Person>({
        columns,
        rows: rows.slice(0, 60),
        rowKey: (r) => r.id,
        mode: "pagination",
        pageSize: 8,
        select: "single",
        pin: ["name"],
        autofit: false,
      }),
    },
  ],
  options: [
    { name: "rows / columns", type: "Row[] / DataTableColumn<Row>[]", description: "Data and column definitions (cell, footer, align, width, minWidth, sortable, sortValue, filter, pinned, visible)." },
    { name: "mode", type: '"virtual" | "pagination"', default: '"virtual"', description: "Virtual scroll or paginated leaf rows." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Fixed row height (32 / 40 / 48px)." },
    { name: "height", type: "number | string", default: "420", description: "Viewport height (virtual mode)." },
    { name: "pageSize", type: "number", default: "20", description: "Leaf rows per page (pagination mode)." },
    { name: "pin", type: "string[]", description: 'Column keys pinned to the left, e.g. pin: ["name"]. Pinned headers stay visible while scrolling in both directions.' },
    { name: "autofit", type: "boolean", default: "true", description: "Scale columns to fill the available width." },
    { name: "select", type: '"single" | "multiple" | false', default: "false", description: "Checkbox column at the start of the grid." },
    { name: "cellSelection", type: "boolean", default: "true", description: "Excel-like cell range selection with drag and keyboard." },
    { name: "groupBy", type: "string[]", description: "Multilevel grouping rendered as an expandable tree." },
    { name: "rowKey", type: "(row, index) => string | number", description: "Stable key used by checkbox selection." },
    { name: "filterKey / filterPlaceholder", type: "string", description: "Restrict the global filter to one key; placeholder text." },
    { name: "onSelectionChange", type: "(selection) => void", description: "Receives selected rows and indexes, cell refs, columns, range and count (filtered, sorted and grouped leaves)." },
    { name: "onRowAction", type: "(row) => void", description: "Row action (open a Dialog or Winbox to edit)." },
    { name: "stickyHeader", type: "boolean", default: "true", description: "Keep the header visible while scrolling vertically." },
  ],
};
