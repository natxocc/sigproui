/**
 * README hero shot: a composed dark-theme dashboard that showcases the most
 * visual sigproui components (Sidebar, Chart, Kanban, DataTable, form
 * controls, Steps…). Not part of the docs gallery — built standalone with
 * `bun run scripts/build-hero.ts` and screenshotted from /hero.html.
 */
import { mount, signal } from "sigpro";
import { exposeTags } from "sigpro/tags";
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  Chart,
  Color,
  DataTable,
  Icon,
  Indicator,
  Input,
  Kanban,
  Knob,
  Progress,
  Rating,
  Separator,
  Sidebar,
  Slider,
  Steps,
  Switch,
  Tag,
  ToggleGroup,
  locale,
} from "../src/index.ts";

exposeTags();
locale("en");

const { div, span, p, h2 } = window as any;

/* ------------------------------------------------------------------ data -- */

const months = [
  { month: "Jan", sales: 42, profit: 24 },
  { month: "Feb", sales: 55, profit: 30 },
  { month: "Mar", sales: 38, profit: 18 },
  { month: "Apr", sales: 64, profit: 36 },
  { month: "May", sales: 72, profit: 40 },
  { month: "Jun", sales: 60, profit: 34 },
  { month: "Jul", sales: 80, profit: 48 },
  { month: "Aug", sales: 76, profit: 42 },
];

const teams = ["Platform", "Design", "Data", "Ops"];
const roles = ["Admin", "Editor", "Viewer", "Manager"];
const statuses = ["active", "pending", "inactive"];
const names = [
  "Ada Lovelace", "Alan Turing", "Grace Hopper", "Linus Torvalds",
  "Margaret Hamilton", "Barbara Liskov", "Donald Knuth", "Edsger Dijkstra",
  "Ken Thompson", "Dennis Ritchie",
];

const members = Array.from({ length: 80 }, (_, i) => ({
  id: i + 1,
  name: names[i % names.length] + (i >= names.length ? " " + (Math.floor(i / names.length) + 1) : ""),
  email: "user" + (i + 1) + "@example.com",
  team: teams[i % teams.length],
  role: roles[Math.floor(i / 4) % roles.length],
  salary: 45000 + ((i * 3250) % 90000),
  status: statuses[i % statuses.length],
}));

const kanbanColumns = [
  {
    id: "backlog",
    title: "Backlog",
    cards: [
      {
        id: "b1",
        title: "Keyboard navigation",
        tags: [{ label: "a11y", variant: "outline" }],
        assignees: [{ text: "CM" }],
        checklist: { done: 0, total: 4 },
      },
      {
        id: "b2",
        title: "Column reordering",
        tags: [{ label: "enhancement", variant: "info" }],
        assignees: [{ text: "AL" }, { text: "SP" }],
      },
    ],
  },
  {
    id: "doing",
    title: "In progress",
    color: "#6366F1",
    wipLimit: 3,
    cards: [
      {
        id: "d1",
        title: "Polish drop indicators",
        tags: [{ label: "ui", variant: "warning" }],
        priority: "high",
        dueDate: "2026-12-26",
        assignees: [{ text: "SP" }, { text: "NL" }],
        comments: 4,
        attachments: 2,
      },
      {
        id: "d2",
        title: "Fix filter popovers",
        tags: [{ label: "bug", variant: "error" }],
        priority: "urgent",
        dueDate: "2026-12-20",
        checklist: { done: 1, total: 3 },
      },
    ],
  },
  {
    id: "review",
    title: "Review",
    cards: [
      {
        id: "r1",
        title: "Docs gallery page",
        tags: [{ label: "docs", variant: "info" }],
        priority: "medium",
        assignees: [{ text: "AL" }],
        comments: 2,
      },
      {
        id: "r2",
        title: "XLSX export styles",
        tags: [{ label: "export", variant: "secondary" }],
        priority: "low",
      },
    ],
  },
  {
    id: "done",
    title: "Done",
    color: "#22C55E",
    cards: [
      {
        id: "s1",
        title: "Native DnD base",
        tags: [{ label: "done", variant: "success" }],
        assignees: [{ text: "SP" }],
      },
      {
        id: "s2",
        title: "moveKanbanCard() helper",
        tags: [{ label: "done", variant: "success" }],
      },
    ],
  },
];

/* --------------------------------------------------------------- pieces -- */

const controlCell = (label: string, control: any) =>
  div({ class: "hero-control" }, [control, span({ class: "hero-control-label" }, label)]);

const volume = signal(64);
const rating = signal(4);
const brightness = signal(72);
const upload = signal(68);
const notifications = signal(true);
const accent = signal("#8b5cf6");

const controlsCard = Card(
  { title: "Controls", description: "Reactive props, live state", class: "hero-card" },
  div({ class: "hero-controls" }, [
    div({ class: "hero-control" }, [
      Knob({ value: volume, onValueChange: (v: number) => volume(v), size: 84, label: "Volume" }),
    ]),
    controlCell("Rating", Rating({ value: rating, onValueChange: (v: number) => rating(v) })),
    controlCell("Brightness", Slider({ value: brightness, onValueChange: (v: number) => brightness(v), style: "width: 90%" })),
    controlCell("Upload", Progress({ value: upload, max: 100 })),
    controlCell("Notifications", Switch({ checked: notifications, onCheckedChange: (v: boolean) => notifications(v) })),
    controlCell("Accent", Color({ value: accent, onValueChange: (v: string) => accent(v), mode: "palette", size: "sm" })),
  ]),
);

const revenueCard = Card(
  { title: "Revenue", description: "Last 8 months", class: "hero-card" },
  div({ class: "hero-fill" }, [
    Chart({
      type: "area",
      data: months,
      x: "month",
      y: [
        { key: "sales", label: "Sales", color: "#818cf8" },
        { key: "profit", label: "Profit", color: "#34d399" },
      ],
      smooth: true,
      height: 268,
      line: [{ value: 70, color: "#f87171", width: 1.5, dash: [6, 4], label: "Target" }],
      "aria-label": "Revenue chart",
    }),
  ]),
);

const trafficCard = Card(
  { title: "Traffic", description: "By source", class: "hero-card" },
  div({ class: "hero-fill" }, [
    Chart({
      type: "donut",
      data: [
        { label: "Organic", total: 42 },
        { label: "Direct", total: 26 },
        { label: "Referral", total: 18 },
        { label: "Social", total: 14 },
      ],
      name: "label",
      value: "total",
      colors: ["#818cf8", "#34d399", "#fbbf24", "#f472b6"],
      height: 268,
      "aria-label": "Traffic sources",
    }),
  ]),
);

const boardCard = Card(
  { title: "Sprint board", description: "Drag, filter, archive — all built in", class: "hero-card" },
  div({ class: "hero-fill" }, [
    Kanban({ columns: kanbanColumns }),
  ]),
);

const membersCard = Card(
  { title: "Members", description: "Virtual rows · grouping · selection", class: "hero-card" },
  div({ class: "hero-fill" }, [
    DataTable({
      columns: [
        { key: "name", header: "Name", sortable: true },
        { key: "team", header: "Team", sortable: true, width: 90 },
        {
          key: "salary",
          header: "Salary",
          sortable: true,
          align: "right",
          cell: (r: any) => "$" + r.salary.toLocaleString("en-US"),
        },
        {
          key: "status",
          header: "Status",
          width: 88,
          cell: (r: any) =>
            Tag({ variant: r.status === "active" ? "success" : r.status === "pending" ? "warning" : "outline" }, r.status),
        },
      ],
      rows: members,
      rowKey: (r: any) => r.id,
      mode: "virtual",
      size: "sm",
      height: 252,
      autofit: true,
      select: "multiple",
      groupBy: ["team"],
    }),
  ]),
);

const topbar = div({ class: "hero-topbar" }, [
  h2({ class: "hero-title" }, "Dashboard"),
  span({ class: "hero-subtitle" }, "sigproui at a glance"),
  div({ class: "hero-spacer" }),
  div({ class: "hero-search" }, Input({ type: "search", placeholder: "Search…" })),
  ToggleGroup({
    variant: "outline",
    items: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
      { value: "month", label: "Month" },
    ],
    value: "week",
  }),
  Indicator({ variant: "info", pulse: true, label: "Live" }),
  Badge(
    { value: 12, variant: "error" },
    Button({ variant: "ghost", size: "icon", "aria-label": "Inbox" }, Icon({ name: "mail", size: 18 })),
  ),
  AvatarGroup(
    { "aria-label": "Team" },
    Avatar({ text: "AL", alt: "Ada Lovelace" }),
    Avatar({ text: "AT", alt: "Alan Turing" }),
    Avatar({ text: "GH", alt: "Grace Hopper" }),
    Avatar({ text: "+5" }),
  ),
  Button({}, "New project"),
]);

const footer = div({ class: "hero-footer" }, [
  Steps({
    value: 1,
    items: [
      { label: "Connect data", description: "request() helper" },
      { label: "Theme it", description: "oklch tokens" },
      { label: "Ship it", description: "zero CSS frameworks" },
    ],
  }),
  Separator({ orientation: "vertical", decorative: true }),
  Indicator({ variant: "success", label: "Operational" }),
  Tag({ variant: "info" }, "v2.1.3"),
]);

const sidebar = Sidebar(
  {
    class: "hero-sidebar",
    header: "sigproui",
    items: [
      { label: "Dashboard", icon: Icon({ name: "home", size: 16 }), active: true },
      { label: "Inbox", icon: Icon({ name: "inbox", size: 16 }), badge: "12" },
      { label: "Projects", icon: Icon({ name: "folder", size: 16 }), badge: "3" },
      { label: "Team", icon: Icon({ name: "users", size: 16 }) },
      { label: "Calendar", icon: Icon({ name: "calendar", size: 16 }) },
      { label: "Settings", icon: Icon({ name: "settings", size: 16 }), disabled: true },
    ],
    footer: Button({ variant: "ghost", size: "sm" }, "Log out"),
  },
  div({ class: "hero-maincol" }, [topbar, div({ class: "hero-row hero-row-a" }, [revenueCard, trafficCard, controlsCard]), div({ class: "hero-row hero-row-b" }, [boardCard, membersCard]), footer]),
);

mount(() => sidebar, "#app");