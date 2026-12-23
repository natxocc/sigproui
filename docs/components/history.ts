import type { ComponentPage } from "../page.ts";

const demoCode = `// import { History, createHistoryDemo } from "sigproui/apps";
// import "sigproui/apps.css";

const demo = createHistoryDemo();

const pushLiveEvent = () =>
  demo.service.append({
    id: "live-" + Date.now(),
    timestamp: new Date(),
    category: "access",
    action: "login",
    actor: {
      id: "u-ana",
      name: "Ana López",
      email: "ana@acme.studio",
      role: "Editor",
      type: "user",
    },
    source: "Portal",
    resource: { type: "sessions", id: "sess-live", label: "Web session" },
    summary: "Ana López signed in from a new device",
    ip: "83.56.14.120",
  });

return div(
  { style: "display:flex;flex-direction:column;gap:.75rem;width:100%;" },
  [
    div(
      { style: "display:flex;justify-content:flex-end;" },
      Button(
        { variant: "outline", size: "sm", onclick: pushLiveEvent },
        "Simulate live sign-in",
      ),
    ),
    History({ gateway: demo.gateway }),
  ],
);`;

export const historyPage: ComponentPage = {
  id: "history",
  title: "History",
  kind: "app",
  description:
    "Read-only audit panel for access events, database writes, user actions and system activity. It composes existing sigproui components — ToggleGroup, Input, DatePickerRange, Select, Combobox, DataTable, Pagination, Drawer, Tabs, Alert, Empty and Tooltip — over a transport-agnostic gateway with filters, date range, live tail, detail drawer with before/after changes and CSV/XLSX export. `InMemoryHistoryService` and `createHistoryDemo()` provide a complete fixture with live append support.",
  demos: [
    { id: "history", label: "Audit panel", code: demoCode },
  ],
  usage: `<History({ gateway, initialQuery?, title?, subtitle?, live?, pageSize?, class? }) />`,
  props: [
    {
      name: "gateway",
      type: "HistoryGateway",
      description:
        "Filtered, sorted and paginated audit source: `load(query, signal?)` plus optional `subscribe(listener)` for live updates.",
    },
    {
      name: "initialQuery",
      type: "HistoryQuery",
      description:
        "Initial filters, date range, sort and page. Supports text, category, severities, outcomes, sources, actorIds, actions, resourceTypes, from/to, sort, page and pageSize.",
    },
    {
      name: "title",
      type: "string",
      default: "\"History\"",
      description: "Header title. Labels and dates follow the active sigproui locale.",
    },
    {
      name: "subtitle",
      type: "string",
      description: "Optional header subtitle.",
    },
    {
      name: "live",
      type: "boolean",
      default: "true",
      description:
        "Reload silently when the gateway emits changes. Disabled automatically when the gateway has no `subscribe`.",
    },
    {
      name: "pageSize",
      type: "number",
      default: "20",
      description: "Rows requested per page; also seeds the initial pagination.",
    },
    {
      name: "class",
      type: "string | (() => string | undefined)",
      description: "Merged into the root `.sp-history` element.",
    },
  ],
  events: [
    {
      name: "gateway.load(query, signal?)",
      type: "Promise<HistoryPage>",
      description:
        "Receives the active filters, date bounds, sort and page. Returns `{ events, total, page, pageSize, pageCount, facets }`; facets feed the category counts, stat cards and filter option lists.",
    },
    {
      name: "gateway.subscribe(listener)",
      type: "() => () => void",
      description:
        "Optional live source. When enabled, new activity reloads the current page silently and returns an unsubscribe function.",
    },
  ],
  content: {
    type: "—",
    description:
      "History renders its own header, filters, table, pagination and detail drawer. Use the gateway to supply events and facets; no extra controls need to be invented.",
  },
};
