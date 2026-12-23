import type { ComponentPage } from "../page.ts";

export const dashboardPage: ComponentPage = {
  id: "dashboard",
  title: "Dashboard",
  kind: "app",
  description:
    "Personal widget grid. The app registers widget types in catalog and stores instances in widgets; the dashboard handles layout, drag & drop, resizing, the add palette and per-widget settings. Layouts are plain JSON (DashboardWidget[]) emitted through onWidgetsChange, so each user's board can be persisted in localStorage or a backend without the component knowing. Pure helpers (resolveDashboardLayout, moveDashboardWidget, compactDashboardWidgets…) apply changes immutably.",
  demos: [
    {
      id: "launcher",
      label: "App launcher",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Dashboard, appLinkWidget } from "sigproui/apps";
// import { toast } from "sigproui";
// import "sigproui/apps.css";
// import "sigproui/apps.css";

// appLinkWidget() is a catalog type: a tile that opens another app.
// Click "Edit" to drag, resize, add or remove widgets.
const widgets = signal([
  { id: "mail", type: "app-link", x: 0, y: 0, w: 3, h: 1, config: { label: "Mail", href: "#mail", icon: "mail", description: "Inbox and threads" } },
  { id: "calendar", type: "app-link", x: 3, y: 0, w: 3, h: 1, config: { label: "Calendar", href: "#calendar", icon: "calendar", description: "Meetings and events" } },
  { id: "files", type: "app-link", x: 6, y: 0, w: 3, h: 1, config: { label: "Files", href: "#files", icon: "folder", description: "Shared documents" } },
  { id: "team", type: "app-link", x: 0, y: 1, w: 3, h: 1, config: { label: "Team", href: "#team", icon: "users", description: "People directory" } },
]);

return div({ class: "w-full" }, [
  Dashboard({
    title: "Workspace",
    widgets,
    onWidgetsChange: (next) => widgets(next),
    catalog: [appLinkWidget()],
    editable: true,
    onOpen: (widget) => toast({ title: String(widget.config?.label ?? widget.type) }),
  }),
]);`,
    },
    {
      id: "kpis",
      label: "KPIs and notes",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Dashboard, kpiWidget, noteWidget } from "sigproui/apps";
// import "sigproui/apps.css";

// Built-in catalog types accept per-instance config: numbers, deltas,
// sparkline trends and markdown notes. No catalog prop → all built-ins.
const widgets = signal([
  { id: "revenue", type: "kpi", x: 0, y: 0, w: 3, h: 2, config: { label: "Revenue", value: "48.2k", delta: 12, suffix: "%", trend: [12, 18, 15, 22, 20, 28, 34] } },
  { id: "users", type: "kpi", x: 3, y: 0, w: 3, h: 2, config: { label: "Active users", value: "1,284", delta: -3, suffix: "%", trend: [30, 28, 32, 26, 24, 25, 22] } },
  { id: "note", type: "note", x: 6, y: 0, w: 6, h: 2, config: { text: "## Weekly review\\n\\n- Ship the dashboard\\n- Review Q4 numbers" } },
]);

return div({ class: "w-full" }, [
  Dashboard({
    widgets,
    onWidgetsChange: (next) => widgets(next),
    catalog: [kpiWidget(), noteWidget()],
    editable: true,
  }),
]);`,
    },
    {
      id: "custom",
      label: "Custom widget type",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Dashboard } from "sigproui/apps";
// import { Button, Badge } from "sigproui";
// import "sigproui/apps.css";
// import "sigproui/apps.css";

// A widget type is plain data: id, title, default size and a render function.
const inboxType = {
  id: "inbox",
  title: "Inbox",
  icon: "inbox",
  defaultSize: { w: 4, h: 2 },
  defaultConfig: () => ({ count: 3 }),
  getTitle: (widget) => "Inbox (" + (widget.config?.count ?? 0) + ")",
  render: (widget, api) =>
    div({ class: "flex flex-col gap-2" }, [
      Badge({ value: Number(widget.config?.count ?? 0) }, h("span", {}, "Unread messages")),
      Button({ size: "sm", variant: "outline", onclick: () => api.updateConfig({ count: Number(widget.config?.count ?? 0) + 1 }) }, "Mark one more"),
      Button({ size: "sm", variant: "ghost", onclick: () => api.remove() }, "Remove widget"),
    ]),
};

const widgets = signal([
  { id: "inbox", type: "inbox", x: 0, y: 0, w: 4, h: 2, config: { count: 3 } },
]);

return div({ class: "w-full" }, [
  Dashboard({
    widgets,
    onWidgetsChange: (next) => widgets(next),
    catalog: [inboxType],
    editable: true,
  }),
]);`,
    },
  ],
  usage: "Dashboard({ widgets, onWidgetsChange, catalog, editable, onOpen, columns })",
  props: [
    { name: "widgets", type: "DashboardWidget[] | (() => DashboardWidget[])", description: "Widget instances. A plain array is uncontrolled (the dashboard owns them); a getter is controlled (pair it with onWidgetsChange)." },
    {
      name: "widgets[]",
      type: "DashboardWidget",
      description: "One instance: id, type, x/y/w/h (grid cells), optional title, config and locked.",
      of: [
        { name: "id", type: "string", description: "Stable instance id." },
        { name: "type", type: "string", description: "Catalog type id used to render it." },
        { name: "x / y", type: "number", description: "Column and row index (0-based)." },
        { name: "w / h", type: "number", description: "Size in columns and rows." },
        { name: "title", type: "string", description: "Overrides the catalog title in the header." },
        { name: "config", type: "Record<string, unknown>", description: "Per-instance settings consumed by the type's render/settings." },
        { name: "locked", type: "boolean", description: "Blocks move and resize while editing." },
      ],
    },
    { name: "onWidgetsChange", type: "(widgets: DashboardWidget[]) => void", description: "Emitted with the full next layout on every change. Persist it anywhere." },
    {
      name: "catalog",
      type: "DashboardWidgetType[] | (() => DashboardWidgetType[])",
      description: "Widget types available in the add palette. Defaults to the built-in catalog.",
      of: [
        { name: "id", type: "string", description: "Type id referenced by instances." },
        { name: "title", type: "Child", description: "Label in the palette and widget header." },
        { name: "description", type: "Child", description: "Secondary text in the add palette." },
        { name: "icon", type: "IconName", description: "Header and palette icon." },
        { name: "defaultSize", type: "{ w, h }", description: "Size for new instances (default 3×2)." },
        { name: "minSize / maxSize", type: "{ w, h }", description: "Resize bounds." },
        { name: "defaultConfig", type: "() => Record<string, unknown>", description: "Seed config for new instances." },
        { name: "getTitle", type: "(widget) => Child", description: "Header title derived from the instance." },
        { name: "render", type: "(widget, api) => Child", description: "Widget body. Rebuilt when the instance type/config/title changes." },
        { name: "settings", type: "(widget, api) => Child", description: "Configuration panel shown by the gear button in edit mode." },
      ],
    },
    { name: "editable", type: "boolean | (() => boolean)", default: "false", description: "Edit mode: drag, resize, add, configure and remove widgets." },
    { name: "onEditableChange", type: "(editable: boolean) => void", description: "Emitted when the built-in Edit/Done buttons toggle edit mode." },
    { name: "onOpen", type: "(widget: DashboardWidget) => void", description: "Clicking a widget outside edit mode calls this (usually to navigate)." },
    { name: "defaultWidgets", type: "DashboardWidget[]", description: "Seed for the Reset layout button; when present, edit mode shows it." },
    { name: "columns", type: "number", default: "12", description: "Grid columns. Collapses to one column below 640px." },
    { name: "rowHeight", type: "number", default: "72", description: "Row height in px." },
    { name: "gap", type: "number", default: "12", description: "Grid gap in px." },
    { name: "title", type: "Child", description: "Toolbar title." },
    { name: "toolbar", type: "boolean", default: "true", description: "Show the header with the title and Edit/Add/Reset/Done actions." },
    { name: "empty", type: "Child", description: "Custom empty state (replaces the default Empty block)." },
    { name: "class", type: "string | (() => string)", description: "Extra classes merged on the root." },
  ],
  events: [
    { name: "onWidgetsChange", type: "(widgets: DashboardWidget[]) => void", description: "Any layout change (move, resize, add, remove, config edit)." },
    { name: "onEditableChange", type: "(editable: boolean) => void", description: "Edit mode toggled from the toolbar." },
    { name: "onOpen", type: "(widget: DashboardWidget) => void", description: "Widget activated in view mode (click, Enter or Space)." },
  ],
};
