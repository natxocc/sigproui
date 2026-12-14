import { signal } from "sigpro";
import { Badge, Button, DataTable, Winbox, toast } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";
import { h } from "sigpro";
import { p, div, span } from "../dom.ts";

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
] as const;

const rows: Person[] = Array.from({ length: 200 }, (_, i) => {
  const name = names[i % names.length] + (i >= names.length ? ` ${Math.floor(i / names.length) + 1}` : "");
  return {
    id: i + 1,
    name,
    email: name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/\.$/, "") + "@example.com",
    role: roles[i % roles.length]!,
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

const columns = [
  { key: "id", header: "ID", width: 70, sortable: true, filter: "number" as const },
  { key: "name", header: "Name", width: 180, sortable: true, filter: "text" as const, pinned: "left" as const },
  { key: "email", header: "Email", width: 240, sortable: true, filter: "text" as const },
  { key: "team", header: "Team", width: 120, sortable: true, filter: { type: "select" as const, options: teams.map((t) => ({ value: t, label: t })) } },
  { key: "role", header: "Role", width: 120, sortable: true, filter: { type: "select" as const, options: roles.map((r) => ({ value: r, label: r })) } },
  { key: "age", header: "Age", width: 90, sortable: true, filter: "number" as const, align: "right" as const },
  { key: "salary", header: "Salary", width: 120, sortable: true, filter: "number" as const, align: "right" as const, cell: (r: Person) => "$" + r.salary.toLocaleString() },
  { key: "status", header: "Status", width: 110, sortable: true, filter: "select" as const, filterOptions: statuses.map((s) => ({ value: s, label: s })), cell: (r: Person) => statusBadge(r.status) },
  { key: "joined", header: "Joined", width: 130, sortable: true, filter: "date" as const },
];

export const dataTablePage: ComponentPage = {
  id: "data-table",
  title: "DataTable",
  description: "Data grid with virtual scroll or pagination, fixed row sizes (sm/default/lg), sorting (multi-column with Shift), column filters, resize/reorder/pin/show-hide via context menu, row/cell-range selection, keyboard navigation, grouping tree, and CSV export.",
  examples: [
    {
      title: "Virtual mode (200 rows)",
      code: `DataTable({
  columns,
  rows,
  rowKey: (r) => r.id,
  mode: "virtual",
  size: "default",
  height: 420,
  selection: "cell-range",
  groupBy: ["team", "role"],
  onRowAction: (row) => openEdit(row),
})`,
      element: div({ class: "grid gap-3" }, [
        DataTable<Person>({
          columns,
          rows,
          rowKey: (r) => r.id,
          mode: "virtual",
          size: "default",
          height: 420,
          selection: "cell-range",
          groupBy: ["team", "role"],
          onRowAction: (row) => { editing(row); editOpen(true); },
        }),
        Winbox({
          open: editOpen,
          onOpenChange: (v) => editOpen(v),
          title: () => editing() ? `Edit: ${editing()!.name}` : "Edit",
        }, () => {
          const row = editing();
          if (!row) return p("No row selected.");
          return div({ class: "grid gap-2" }, [
            p({}, [span({ style: "font-weight:600" }, "Name: "), row.name]),
            p({}, [span({ style: "font-weight:600" }, "Email: "), row.email]),
            p({}, [span({ style: "font-weight:600" }, "Team: "), row.team]),
            p({}, [span({ style: "font-weight:600" }, "Role: "), row.role]),
            Button({ size: "sm", onclick: () => { toast({ title: "Saved", description: row.name }); editOpen(false); } }, "Close"),
          ]);
        }),
      ]),
    },
    {
      title: "Pagination mode",
      code: `DataTable({
  columns,
  rows,
  mode: "pagination",
  pageSize: 10,
  size: "sm",
  selection: "multiple-row",
})`,
      element: DataTable<Person>({
        columns: columns.map((c) => ({ ...c, pinned: false as const })),
        rows: rows.slice(0, 60),
        rowKey: (r) => r.id,
        mode: "pagination",
        pageSize: 10,
        size: "sm",
        selection: "multiple-row",
      }),
    },
  ],
  options: [
    { name: "rows / columns", type: "Row[] / DataTableColumn<Row>[]", description: "Data and column definitions." },
    { name: "mode", type: '"virtual" | "pagination"', default: '"virtual"', description: "Virtual scroll or paginated rows." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Fixed row height/spacing." },
    { name: "pageSize", type: "number", default: "20", description: "Rows per page (pagination mode)." },
    { name: "height", type: "number", default: "420", description: "Viewport height in px (virtual mode)." },
    { name: "selection", type: '"none" | "row" | "multiple-row" | "cell-range"', default: '"none"', description: "Row or Excel-like cell-range selection." },
    { name: "groupBy", type: "string[]", description: "Multilevel grouping (tree)." },
    { name: "rowKey", type: "(row, index) => string | number", description: "Stable row key for selection." },
    { name: "filterKey / filterPlaceholder", type: "string", description: "Legacy global filter field." },
    { name: "onRowAction", type: "(row) => void", description: "Row action (e.g. open edit Dialog/Winbox)." },
  ],
};
