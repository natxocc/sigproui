import { signal } from "sigpro";
import {
  Tag,
  Button,
  Chart,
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
  Tag({ variant: s === "active" ? "default" : s === "pending" ? "secondary" : "outline" }, s);

const editOpen = signal(false);
const editing = signal<Person | null>(null);
const selectionJson = signal("Drag across cells (or use the checkboxes) to see the selection data.");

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
  },
  {
    key: "salary",
    header: "Salary",
    width: 120,
    sortable: true,
    align: "right",
    filter: "number",
    cell: (r) => "$" + r.salary.toLocaleString(),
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

// Demo: semantic per-cell colors via `cellStyle` (also exported to XLSX).
// A second dataset ("Team quotas") feeds conditions into the main table:
// cellStyle is just a closure, so it can look up anything — here a Map built
// from another table's rows.
const quotas = teams.map((t, i) => ({ team: t, quota: 60_000 + i * 15_000 }));
const quotaByTeam = new Map(quotas.map((q) => [q.team, q.quota]));

const coloredColumns: DataTableColumn<Person>[] = [
  { key: "name", header: "Name", width: 180, sortable: true },
  {
    key: "role",
    header: "Role",
    width: 110,
    // Only this cell's value matters → use the `value` param (r is unused).
    cellStyle: (_r, v) =>
      v === "Admin" ? { background: "#ede9fe", color: "#5b21b6", bold: true } : undefined,
  },
  {
    key: "age",
    header: "Age",
    width: 80,
    align: "right",
    // Cross-column rule (same row): highlight old admins only.
    cellStyle: (r) =>
      r.role === "Admin" && r.age >= 55
        ? { background: "#fee2e2", color: "#991b1b" }
        : undefined,
  },
  {
    key: "salary",
    header: "Salary",
    width: 120,
    align: "right",
    // Cross-table rule: compare against the quotas of the OTHER table.
    cellStyle: (r) => {
      const q = quotaByTeam.get(r.team);
      if (q == null) return undefined;
      if (r.salary > q * 1.25) return { background: "#dcfce7", color: "#166534", bold: true };
      if (r.salary < q * 0.75) return { background: "#fee2e2", color: "#991b1b" };
      return undefined;
    },
  },
  {
    key: "status",
    header: "Status",
    width: 105,
    // cellStyle (semantic) → UI + XLSX export…
    cellStyle: (_r, v) =>
      v === "pending" ? { background: "#fef9c3", color: "#854d0e" } : undefined,
    // …cellClass (plain CSS class) → UI only. Class defined in docs.css.
    cellClass: (_r, v) => (v === "inactive" ? "dt-demo-muted" : undefined),
  },
];

const quotaColumns: DataTableColumn<(typeof quotas)[number]>[] = [
  { key: "team", header: "Team", width: 120 },
  {
    key: "quota",
    header: "Quota",
    width: 120,
    align: "right",
    cell: (q) => "$" + q.quota.toLocaleString(),
  },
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
    "Virtualized data grid: Excel-like cell selection by default, optional checkbox selection, sorting (Shift for multi-column), filter popovers built with sigproui controls, configurable pinned columns, autofit, multilevel grouping tree, fixed header, keyboard navigation, semantic per-cell colors (cellStyle) and CSV/XLSX export.",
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
        "Cell range selection is always available (drag to select a rectangle). `select: \"multiple\"` adds the checkbox column; `pin` keeps the name column visible while scrolling horizontally. The status bar shows range stats (Min/Max/Avg/Sum/Count) for numeric selections.",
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
  onSelectionChange: (selection) => {
    console.log(selection.rows, selection.range);
  },
  onRowAction: (row) => {
    console.log("row action", row);
  },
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
                  rows: s.rows,
                  columns: s.columns,
                  range: s.range,
                  count: s.count,
                  cells: s.cells.map((c) => ({
                    rowIndex: c.rowIndex,
                    key: c.key,
                    value: c.value,
                  })),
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
        pre(
          {
            class: "demo-json",
            style:
              "max-height:220px;overflow:auto;margin:0;padding:0.75rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--muted);font-size:12px;line-height:1.45;",
          },
          () => selectionJson(),
        ),
      ]),
    },
    {
      title: "Colored cells (cellStyle)",
      description:
        "Two styling hooks per column: `cellStyle(row, value)` returns a semantic style (`background`, `color`, `bold`, `italic`) applied to the whole <td> AND forwarded to the XLSX export as real Excel fills/fonts; `cellClass(row, value)` returns a plain CSS class for the <td> (UI only — classes are not readable by the exporter). Rules can read any column of the row — and even data from another table: they are just closures, so they can look up a Map built from a second dataset (see Salary vs. the Team quotas table below). Table-level `rowStyle`/`rowClass` do the same for whole rows (UI only): here Manager rows get a slate tint via rowStyle and inactive rows fade via rowClass.",
      code: `// Second dataset feeding conditions into the main table:
const quotaByTeam = new Map(quotas.map((q) => [q.team, q.quota]));

columns: [
  // Only this cell's value matters → use (row, value), ignore row:
  { key: "role", header: "Role",
    cellStyle: (_r, v) => v === "Admin"
      ? { background: "#ede9fe", color: "#5b21b6", bold: true } : undefined },
  // Rule spans columns of the same row → use (row):
  { key: "age", header: "Age", align: "right",
    cellStyle: (r) => r.role === "Admin" && r.age >= 55
      ? { background: "#fee2e2", color: "#991b1b" } : undefined },
  { key: "salary", header: "Salary", align: "right",
    // cross-table rule: compare against the OTHER table's data
    cellStyle: (r) => {
      const q = quotaByTeam.get(r.team);
      if (q == null) return undefined;
      if (r.salary > q * 1.25) return { background: "#dcfce7", color: "#166534", bold: true };
      if (r.salary < q * 0.75) return { background: "#fee2e2", color: "#991b1b" };
    } },
  // cellClass = plain CSS class, UI only (class defined in your stylesheet):
  { key: "status", header: "Status",
    cellClass: (_r, v) => v === "inactive" ? "dt-demo-muted" : undefined },
]

DataTable({
  columns, rows,
  // Table-level hooks style the whole row (UI only):
  rowStyle: (r) => r.role === "Manager"
    ? { background: "#f1f5f9", color: "#475569" } : undefined,
  rowClass: (r) => r.status === "inactive" ? "dt-demo-row-inactive" : undefined,
});`,
      element: div({ class: "grid gap-3" }, [
        DataTable<(typeof quotas)[number]>({
          columns: quotaColumns,
          rows: quotas,
          rowKey: (q) => q.team,
          mode: "pagination",
          pageSize: 4,
          autofit: false,
        }),
        p(
          { class: "text-xs text-muted-foreground" },
          "The table above feeds the Salary column below: green = salary > quota × 1.25, red = salary < quota × 0.75.",
        ),
        DataTable<Person>({
          columns: coloredColumns,
          rows: rows.slice(0, 60),
          rowKey: (r) => r.id,
          mode: "pagination",
          pageSize: 8,
          height: 390,
          autofit: false,
          // Table-level hooks style the whole row (UI only):
          rowStyle: (r) =>
            r.role === "Manager" ? { background: "#f1f5f9", color: "#475569" } : undefined,
          rowClass: (r) => (r.status === "inactive" ? "dt-demo-row-inactive" : undefined),
        }),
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
  height: 390,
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
        height: 390,
        select: "single",
        pin: ["name"],
        autofit: false,
      }),
    },
    {
      title: "DataTable + Chart (filtered rows)",
      description:
        "Filter or sort the table and watch the chart update reactively. `onFilterChange` / `onSortChange` emit the filtered rows; feed them to Chart via a signal.",
      code: `const viewRows = signal(rows);

DataTable({
  columns,
  rows,
  onFilterChange: (s) => viewRows(s.rows),
  onSortChange:   (s) => viewRows(s.rows),
});

Chart({
  type: "bar",
  data: () => viewRows(),
  x: "name",
  y: [{ key: "salary", label: "Salary" }],
})`,
      element: (() => {
        const viewRows = signal(rows.slice(0, 30));
        return div({ class: "grid gap-3" }, [
          DataTable<Person>({
            columns: columns.filter((c) => ["name", "salary", "age"].includes(c.key)),
            rows: rows.slice(0, 30),
            rowKey: (r) => r.id,
            mode: "pagination",
            pageSize: 10,
            height: 320,
            autofit: false,
            onFilterChange: (s) => viewRows(s.rows),
            onSortChange: (s) => viewRows(s.rows),
          }),
          Chart({
            type: "bar",
            data: () => viewRows(),
            x: "name",
            y: [{ key: "salary", label: "Salary", color: "#3b82f6" }],
            height: 280,
            tooltip: true,
            legend: false,
          }),
        ]);
      })(),
    },
  ],
  options: [
    { name: "rows / columns", type: "Row[] / DataTableColumn<Row>[]", description: "Data and column definitions (cell, align, width, minWidth, sortable, sortValue, filter, pinned, visible)." },
    { name: "column.cellStyle", type: "(row, value) => DataTableCellStyle | undefined", description: "Semantic per-cell style ({background?, color?, bold?, italic?}). Applied to the whole <td> AND forwarded to XLSX export as real Excel fills/fonts. Use `value` for single-cell rules, `row` for cross-column rules; closures can look up other datasets." },
    { name: "column.cellClass", type: "(row, value) => string | undefined", description: "Plain CSS class added to the <td>. UI only — classes are not readable by the XLSX exporter." },
    { name: "rowStyle", type: "(row) => DataTableRowStyle | undefined", description: "Semantic style applied to every cell of a row ({background?, color?, bold?, italic?}). UI only; `cellStyle` wins on conflicts." },
    { name: "rowClass", type: "(row) => string | undefined", description: "CSS class added to the <tr>. UI only — style its cells from your own stylesheet, e.g. `.my-row .sp-dt-td { … }`." },
    { name: "mode", type: '"virtual" | "pagination"', default: '"virtual"', description: "Virtual scroll or paginated leaf rows." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Fixed row height (32 / 40 / 48px)." },
    { name: "height", type: "number | string", default: "420 (virtual)", description: "Viewport height. Applies to virtual mode by default; set it in pagination mode to keep a stable height." },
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
    { name: "onFilterChange", type: "(state) => void", description: "Fires when the global or a column filter changes. Receives `{ global, columns, rows, rowIndexes }` — `rows` are the filtered rows in the current sort order (same object references as your source array), ready to feed e.g. Chart via `data: () => viewRows()`." },
    { name: "onSortChange", type: "(state) => void", description: "Fires when sorting changes (header click, context menu, reset). Receives `{ sorts, rows, rowIndexes }` — `rows` are the filtered rows in the current sort order." },
    { name: "stickyHeader", type: "boolean", default: "true", description: "Keep the header visible while scrolling vertically." },
  ],
};
