import { h, signal, untrack } from "ignajs";
import type { Child } from "ignajs";
import { cn } from "../core/cn.ts";
import { endOfDay, startOfDay, toISO } from "../core/dates.ts";
import { locale, t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Alert } from "../components/alert.ts";
import { Avatar } from "../components/avatar.ts";
import { Button } from "../components/button.ts";
import { Card } from "../components/card.ts";
import { Combobox } from "../components/combobox.ts";
import { DataTable } from "../components/data-table.ts";
import type { DataTableColumn } from "../components/data-table-types.ts";
import { downloadXlsx } from "../components/data-table-xls.ts";
import { csvEscape, download } from "../components/data-table-utils.ts";
import { DatePickerRange } from "../components/date-picker.ts";
import type { DateRange } from "../components/calendar.ts";
import { DropdownMenu } from "../components/dropdown-menu.ts";
import { Empty } from "../components/empty.ts";
import { Icon } from "../components/icon.ts";
import { Indicator } from "../components/indicator.ts";
import { Input } from "../components/input.ts";
import { Item } from "../components/item.ts";
import { Skeleton } from "../components/misc.ts";
import { Pagination } from "../components/pagination.ts";
import { ScrollArea } from "../components/scroll-area.ts";
import { Select } from "../components/select.ts";
import { Separator } from "../components/separator.ts";
import { Drawer } from "../components/sheet.ts";
import { Spinner } from "../components/spinner.ts";
import { Switch } from "../components/switch.ts";
import { Tabs } from "../components/tabs.ts";
import { Tag } from "../components/tag.ts";
import type { TagVariant } from "../components/tag.ts";
import { toast } from "../components/toast.ts";
import { ToggleGroup } from "../components/toggle-group.ts";
import { Toolbar } from "../components/toolbar.ts";
import { Tooltip } from "../components/tooltip.ts";
import {
  HISTORY_CATEGORIES,
  HISTORY_OUTCOMES,
  HISTORY_SEVERITIES,
  emptyHistoryFacets,
} from "./history-model.ts";
import type {
  HistoryCategory,
  HistoryEvent,
  HistoryGateway,
  HistoryOutcome,
  HistoryPage,
  HistoryQuery,
  HistorySeverity,
  HistorySort,
  HistorySortKey,
} from "./history-model.ts";
import "./history-lang.ts";

export interface HistoryProps {
  /** Data source. Implement it with HTTP or realtime; the UI stays the same. */
  gateway: HistoryGateway;
  /** Initial filters, sort and page. */
  initialQuery?: HistoryQuery;
  title?: string;
  subtitle?: string;
  /** Reload when the gateway emits changes. Default true when supported. */
  live?: boolean;
  /** Rows per page. Default 20. */
  pageSize?: number;
  class?: string | (() => string | undefined);
}

type CategoryFilter = HistoryCategory | "all";
type SeverityFilter = HistorySeverity | "all";
type OutcomeFilter = HistoryOutcome | "all";

interface ActiveFilter {
  key: string;
  label: string;
  clear: () => void;
}

const L = (key: string, vars?: Record<string, string | number>): string =>
  t(key, vars)();

const CATEGORY_VARIANT: Record<HistoryCategory, TagVariant> = {
  access: "info",
  data: "secondary",
  action: "success",
  system: "outline",
};

const CATEGORY_ICON: Record<HistoryCategory, string> = {
  access: "user",
  data: "table",
  action: "list",
  system: "settings",
};

const SEVERITY_VARIANT: Record<HistorySeverity, TagVariant> = {
  info: "info",
  warning: "warning",
  critical: "error",
};

const SEVERITY_INDICATOR: Record<HistorySeverity, "info" | "warning" | "error"> = {
  info: "info",
  warning: "warning",
  critical: "error",
};

const OUTCOME_VARIANT: Record<HistoryOutcome, TagVariant> = {
  success: "success",
  denied: "warning",
  failure: "error",
};

const ALERT_VARIANT: Record<HistorySeverity, "info" | "warning" | "error"> = {
  info: "info",
  warning: "warning",
  critical: "error",
};

function translatedOr(key: string, fallback: string): string {
  const label = L(key);
  return label === key ? fallback : label;
}

function actionLabel(action: string): string {
  return translatedOr(`ig.history.action.${action}`, action);
}

function categoryLabel(category: HistoryCategory): string {
  return translatedOr(`ig.history.category.${category}`, category);
}

function severityLabel(severity: HistorySeverity): string {
  return translatedOr(`ig.history.severity.${severity}`, severity);
}

function outcomeLabel(outcome: HistoryOutcome): string {
  return translatedOr(`ig.history.outcome.${outcome}`, outcome);
}

function formatMoment(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleString(locale(), {
    ...(sameYear ? {} : { year: "numeric" }),
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatFullMoment(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(locale(), {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatValue(value: unknown): string {
  if (value === undefined) return "—";
  if (value === null) return "null";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function hasClock(date: Date): boolean {
  return (
    date.getHours() !== 0 ||
    date.getMinutes() !== 0 ||
    date.getSeconds() !== 0 ||
    date.getMilliseconds() !== 0
  );
}

function resourceLabel(event: HistoryEvent): string {
  const resource = event.resource;
  if (!resource) return "—";
  return resource.label ?? `${resource.type}${resource.id ? `/${resource.id}` : ""}`;
}

function resourceTechnicalLabel(event: HistoryEvent): string {
  const resource = event.resource;
  if (!resource) return "";
  return `${resource.type}${resource.id ? `/${resource.id}` : ""}`;
}

function toggleLabel(text: string, count: number): Element {
  return h("span", { class: "ig-history-toggle" }, [
    h("span", { class: "ig-history-toggle-text" }, text),
    h("span", { class: "ig-history-toggle-count" }, String(count)),
  ]);
}

/**
 * History — management panel for auditing access, database writes, user
 * actions and system activity. It is read-only and gateway-driven: filters,
 * date range, live tail, detail drawer and export are composed from existing
 * ignaui primitives.
 */
export function History(props: HistoryProps): Element {
  const {
    gateway,
    initialQuery,
    title,
    subtitle,
    live: liveProp,
    pageSize: pageSizeProp,
    class: cls,
  } = props;

  const canLive = typeof gateway.subscribe === "function";
  const pageSize = Math.max(1, Math.floor(pageSizeProp ?? initialQuery?.pageSize ?? 20));

  const text = signal(initialQuery?.text ?? "");
  const category = signal<CategoryFilter>(initialQuery?.category ?? "all");
  const severity = signal<SeverityFilter>(initialQuery?.severities?.[0] ?? "all");
  const outcome = signal<OutcomeFilter>(initialQuery?.outcomes?.[0] ?? "all");
  const source = signal(initialQuery?.sources?.[0] ?? "all");
  const resourceType = signal(initialQuery?.resourceTypes?.[0] ?? "all");
  const actorIds = signal<string[]>(initialQuery?.actorIds ? [...initialQuery.actorIds] : []);
  const actions = signal<string[]>(initialQuery?.actions ? [...initialQuery.actions] : []);
  const dateRange = signal<DateRange | null>(
    initialQuery?.from != null || initialQuery?.to != null
      ? {
          from: initialQuery?.from != null ? new Date(initialQuery.from as any) : null,
          to: initialQuery?.to != null ? new Date(initialQuery.to as any) : null,
        }
      : null,
  );
  const sort = signal<HistorySort>(
    initialQuery?.sort ?? { key: "timestamp", dir: "desc" },
  );
  const page = signal(Math.max(1, Math.floor(initialQuery?.page ?? 1)));

  const data = signal<HistoryPage | null>(null);
  const loading = signal(true);
  const refreshing = signal(false);
  const error = signal(false);
  const live = signal((liveProp ?? true) && canLive);
  const selectedEvent = signal<HistoryEvent | null>(null);
  const drawerOpen = signal(false);
  const drawerTab = signal("overview");

  let loadSeq = 0;
  let searchTimer: ReturnType<typeof setTimeout> | undefined;

  const facets = () => data()?.facets ?? emptyHistoryFacets();

  function currentQuery(): HistoryQuery {
    const range = dateRange();
    const from = range?.from
      ? (hasClock(range.from) ? range.from : startOfDay(range.from)).toISOString()
      : undefined;
    const to = range?.to
      ? (hasClock(range.to) ? range.to : endOfDay(range.to)).toISOString()
      : undefined;
    return {
      text: text().trim() || undefined,
      category: category() === "all" ? undefined : (category() as HistoryCategory),
      severities: severity() === "all" ? [] : [severity() as HistorySeverity],
      outcomes: outcome() === "all" ? [] : [outcome() as HistoryOutcome],
      sources: source() === "all" ? [] : [source()],
      resourceTypes: resourceType() === "all" ? [] : [resourceType()],
      actorIds: actorIds(),
      actions: actions(),
      from,
      to,
      sort: sort(),
      page: page(),
      pageSize,
    };
  }

  async function load(
    first = false,
    options: { silent?: boolean } = {},
  ): Promise<void> {
    const seq = ++loadSeq;
    if (first || !data()) loading(true);
    else if (!options.silent) refreshing(true);
    try {
      const result = await gateway.load(currentQuery());
      if (seq !== loadSeq) return;
      data(result);
      error(false);
      page(result.page);
    } catch {
      if (seq !== loadSeq) return;
      error(true);
    } finally {
      if (seq === loadSeq) {
        loading(false);
        refreshing(false);
      }
    }
  }

  function reload(): void {
    page(1);
    void load();
  }

  function clearFilters(): void {
    text("");
    category("all");
    severity("all");
    outcome("all");
    source("all");
    resourceType("all");
    actorIds([]);
    actions([]);
    dateRange(null);
    reload();
  }

  function onSearchInput(value: string): void {
    text(value);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      reload();
    }, 250);
  }

  function openEvent(event: HistoryEvent): void {
    selectedEvent(event);
    drawerTab("overview");
    drawerOpen(true);
  }

  async function copyText(value: string, okKey: string): Promise<void> {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(value);
      toast({ title: L(okKey), variant: "success" });
    } catch {
      toast({ title: L("ig.history.detail.copyUnavailable"), variant: "error" });
    }
  }

  function exportColumns(): { key: string; header: string }[] {
    return [
      { key: "timestamp", header: L("ig.history.detail.timestamp") },
      { key: "category", header: L("ig.history.col.category") },
      { key: "action", header: L("ig.history.col.action") },
      { key: "summary", header: L("ig.history.col.summary") },
      { key: "actor", header: L("ig.history.col.actor") },
      { key: "actorEmail", header: "Email" },
      { key: "resource", header: L("ig.history.col.resource") },
      { key: "source", header: L("ig.history.col.source") },
      { key: "outcome", header: L("ig.history.col.outcome") },
      { key: "severity", header: L("ig.history.col.severity") },
      { key: "ip", header: L("ig.history.detail.ip") },
      { key: "correlationId", header: L("ig.history.detail.correlationId") },
    ];
  }

  function exportRow(event: HistoryEvent): Record<string, string> {
    return {
      timestamp: event.timestamp,
      category: categoryLabel(event.category),
      action: actionLabel(event.action),
      summary: event.summary,
      actor: event.actor?.name ?? L("ig.history.detail.noActor"),
      actorEmail: event.actor?.email ?? "",
      resource: event.resource
        ? `${resourceTechnicalLabel(event)}${event.resource.label ? ` (${event.resource.label})` : ""}`
        : "",
      source: event.source,
      outcome: outcomeLabel(event.outcome),
      severity: severityLabel(event.severity),
      ip: event.ip ?? "",
      correlationId: event.correlationId ?? "",
    };
  }

  async function exportEvents(kind: "csv" | "xlsx"): Promise<void> {
    const current = data();
    if (!current) return;
    try {
      const all = await gateway.load({
        ...currentQuery(),
        page: 1,
        pageSize: Math.max(1, current.total),
      });
      const rows = all.events.map(exportRow);
      const columns = exportColumns();
      if (kind === "csv") {
        const header = columns.map((c) => csvEscape(c.header)).join(",");
        const lines = rows.map((row) =>
          columns.map((c) => csvEscape(row[c.key] ?? "")).join(","),
        );
        download("history.csv", [header, ...lines].join("\n"), "text/csv;charset=utf-8;");
      } else {
        downloadXlsx("history.xlsx", { columns, rows, sheetName: "History" });
      }
      toast({
        title: L("ig.history.exported"),
        description: L("ig.history.exportedDesc", { count: all.events.length }),
        variant: "success",
      });
    } catch {
      toast({ title: L("ig.history.exportError"), variant: "error" });
    }
  }

  function activeFilters(): ActiveFilter[] {
    const list: ActiveFilter[] = [];
    const range = dateRange();
    if (range?.from || range?.to) {
      const from = range.from ? toISO(range.from) : "…";
      const to = range.to ? toISO(range.to) : "…";
      list.push({
        key: "date",
        label: `${L("ig.history.filter.date")}: ${from} – ${to}`,
        clear: () => {
          dateRange(null);
          reload();
        },
      });
    }
    if (category() !== "all") {
      const value = category() as HistoryCategory;
      list.push({
        key: "category",
        label: categoryLabel(value),
        clear: () => {
          category("all");
          reload();
        },
      });
    }
    if (severity() !== "all") {
      const value = severity() as HistorySeverity;
      list.push({
        key: "severity",
        label: `${L("ig.history.filter.severity")}: ${severityLabel(value)}`,
        clear: () => {
          severity("all");
          reload();
        },
      });
    }
    if (outcome() !== "all") {
      const value = outcome() as HistoryOutcome;
      list.push({
        key: "outcome",
        label: `${L("ig.history.filter.outcome")}: ${outcomeLabel(value)}`,
        clear: () => {
          outcome("all");
          reload();
        },
      });
    }
    if (source() !== "all") {
      const value = source();
      list.push({
        key: "source",
        label: `${L("ig.history.filter.source")}: ${value}`,
        clear: () => {
          source("all");
          reload();
        },
      });
    }
    if (resourceType() !== "all") {
      const value = resourceType();
      list.push({
        key: "resource",
        label: `${L("ig.history.filter.resource")}: ${value}`,
        clear: () => {
          resourceType("all");
          reload();
        },
      });
    }
    const names = facets().actors;
    for (const id of actorIds()) {
      const name = names.find((a) => a.id === id)?.name ?? id;
      list.push({
        key: `actor:${id}`,
        label: `${L("ig.history.filter.actor")}: ${name}`,
        clear: () => {
          actorIds(actorIds().filter((value) => value !== id));
          reload();
        },
      });
    }
    for (const action of actions()) {
      list.push({
        key: `action:${action}`,
        label: `${L("ig.history.filter.action")}: ${actionLabel(action)}`,
        clear: () => {
          actions(actions().filter((value) => value !== action));
          reload();
        },
      });
    }
    const query = text().trim();
    if (query) {
      list.push({
        key: "text",
        label: `“${query}”`,
        clear: () => {
          text("");
          reload();
        },
      });
    }
    return list;
  }

  /* ------------------------------- Filters UI ------------------------------ */

  /** Build a control that carries string-only copy and rebuilds on locale change. */
  const localized = (build: () => Element): (() => Element) => () => {
    locale();
    return untrack(build);
  };

  const datePresets = () => [
    {
      label: () => L("ig.history.quick.1h"),
      range: () => {
        const now = new Date();
        return { from: new Date(now.getTime() - 60 * 60 * 1000), to: now };
      },
    },
    {
      label: () => L("ig.history.quick.24h"),
      range: () => {
        const now = new Date();
        return { from: new Date(now.getTime() - 24 * 60 * 60 * 1000), to: now };
      },
    },
    {
      label: () => L("ig.history.quick.7d"),
      range: () => {
        const now = new Date();
        return { from: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), to: now };
      },
    },
    {
      label: () => L("ig.history.quick.30d"),
      range: () => {
        const now = new Date();
        return { from: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), to: now };
      },
    },
  ];

  const categoryItems = () => [
    {
      value: "all",
      label: toggleLabel(L("ig.history.category.all"), facets().total),
    },
    ...HISTORY_CATEGORIES.map((item) => ({
      value: item,
      label: toggleLabel(categoryLabel(item), facets().categories[item]),
    })),
  ];

  const severityItems = () => [
    { value: "all", label: L("ig.history.allSeverities") },
    ...HISTORY_SEVERITIES.map((item) => ({
      value: item,
      label: `${severityLabel(item)} (${facets().severities[item]})`,
    })),
  ];

  const outcomeItems = () => [
    { value: "all", label: L("ig.history.allOutcomes") },
    ...HISTORY_OUTCOMES.map((item) => ({
      value: item,
      label: `${outcomeLabel(item)} (${facets().outcomes[item]})`,
    })),
  ];

  const sourceItems = () => [
    { value: "all", label: L("ig.history.allSources") },
    ...facets().sources.map((item) => ({
      value: item.value,
      label: `${item.value} (${item.count})`,
    })),
  ];

  const resourceItems = () => [
    { value: "all", label: L("ig.history.allResources") },
    ...facets().resourceTypes.map((item) => ({
      value: item.value,
      label: `${item.value} (${item.count})`,
    })),
  ];

  const actorItems = () =>
    facets().actors.map((item) => ({
      value: item.id,
      label: `${item.name} (${item.count})`,
    }));

  const actionItems = () =>
    facets().actions.map((item) => ({
      value: item.value,
      label: `${actionLabel(item.value)} (${item.count})`,
    }));

  const filters = h(
    "section",
    { class: "ig-history-filters", "aria-label": () => L("ig.history.filters") },
    [
      h("div", { class: "ig-history-filter-top" }, [
        ToggleGroup({
          items: () => categoryItems(),
          value: category,
          onValueChange: (value: string) => {
            category(value as CategoryFilter);
            reload();
          },
          size: "sm",
          class: "ig-history-categories",
          "aria-label": () => L("ig.history.filter.category"),
        }),
      ]),
      h("div", { class: "ig-history-filter-grid" }, [
        Input({
          type: "search",
          size: "sm",
          class: "ig-history-control",
          placeholder: () => L("ig.history.search"),
          "aria-label": () => L("ig.history.search"),
          value: () => text(),
          oninput: (event: Event) =>
            onSearchInput((event.target as HTMLInputElement).value),
        } as any),
        localized(() =>
          DatePickerRange({
            value: dateRange,
            onValueChange: (range: DateRange) => {
              dateRange(range);
              reload();
            },
            placeholder: L("ig.history.filter.date"),
            size: "sm",
            class: "ig-history-control ig-history-date",
            "aria-label": () => L("ig.history.filter.date"),
            presets: datePresets(),
          } as any),
        ),
        Select({
          items: () => severityItems(),
          value: severity,
          onValueChange: (value: string) => {
            severity(value as SeverityFilter);
            reload();
          },
          size: "sm",
          class: "ig-history-control",
          "aria-label": () => L("ig.history.filter.severity"),
        }),
        Select({
          items: () => outcomeItems(),
          value: outcome,
          onValueChange: (value: string) => {
            outcome(value as OutcomeFilter);
            reload();
          },
          size: "sm",
          class: "ig-history-control",
          "aria-label": () => L("ig.history.filter.outcome"),
        }),
        Select({
          items: () => sourceItems(),
          value: source,
          onValueChange: (value: string) => {
            source(value);
            reload();
          },
          size: "sm",
          class: "ig-history-control",
          "aria-label": () => L("ig.history.filter.source"),
        }),
        Select({
          items: () => resourceItems(),
          value: resourceType,
          onValueChange: (value: string) => {
            resourceType(value);
            reload();
          },
          size: "sm",
          class: "ig-history-control",
          "aria-label": () => L("ig.history.filter.resource"),
        }),
        localized(() =>
          Combobox({
            items: () => actorItems(),
            multiple: true,
            value: actorIds,
            onValueChange: (value: string[]) => {
              actorIds(value);
              reload();
            },
            placeholder: L("ig.history.allActors"),
            searchPlaceholder: L("ig.search"),
            empty: L("ig.noResults"),
            size: "sm",
            class: "ig-history-control",
            "aria-label": () => L("ig.history.filter.actor"),
          }),
        ),
        localized(() =>
          Combobox({
            items: () => actionItems(),
            multiple: true,
            value: actions,
            onValueChange: (value: string[]) => {
              actions(value);
              reload();
            },
            placeholder: L("ig.history.allActions"),
            searchPlaceholder: L("ig.search"),
            empty: L("ig.noResults"),
            size: "sm",
            class: "ig-history-control",
            "aria-label": () => L("ig.history.filter.action"),
          }),
        ),
      ]),
      () => {
        const active = activeFilters();
        if (active.length === 0) return null;
        return Toolbar(
          {
            class: "ig-history-active-filters",
            role: "toolbar",
            "aria-label": () => L("ig.history.activeFilters"),
          },
          [
            ...active.map((filter) =>
              Button(
                {
                  variant: "outline",
                  size: "sm",
                  class: "ig-history-filter-chip",
                  "aria-label": () =>
                    L("ig.history.removeFilter", { label: filter.label }),
                  onclick: filter.clear,
                },
                [
                  h("span", { class: "ig-history-chip-label" }, filter.label),
                  Icon({ name: "x", size: 12 }),
                ],
              ),
            ),
            Button(
              {
                variant: "ghost",
                size: "sm",
                onclick: clearFilters,
              },
              () => L("ig.history.clearAll"),
            ),
          ],
        );
      },
    ],
  );

  /* --------------------------------- Stats --------------------------------- */

  function statCard(icon: string, labelKey: string, value: () => Child): Element {
    return Card({ class: "ig-history-stat" }, [
      h("span", { class: "ig-history-stat-icon" }, Icon({ name: icon, size: 18 })),
      h("div", { class: "ig-history-stat-text" }, [
        h("span", { class: "ig-history-stat-value" }, value),
        h("span", { class: "ig-history-stat-label" }, () => L(labelKey)),
      ]),
    ]);
  }

  const stats = h("div", { class: "ig-history-stats" }, [
    statCard("list", "ig.history.stats.total", () =>
      data() ? String(facets().total) : "—",
    ),
    statCard("user", "ig.history.stats.access", () =>
      data() ? String(facets().categories.access) : "—",
    ),
    statCard("table", "ig.history.stats.data", () =>
      data() ? String(facets().categories.data) : "—",
    ),
    statCard("triangle-alert", "ig.history.stats.critical", () =>
      data() ? String(facets().severities.critical) : "—",
    ),
  ]);

  /* --------------------------------- Table --------------------------------- */

  const defineDetailButton = (event: HistoryEvent): Element => {
    const button = Button(
      {
        variant: "ghost",
        size: "icon",
        "aria-label": () => L("ig.history.viewDetails"),
        onclick: () => openEvent(event),
      },
      Icon({ name: "eye", size: 16 }),
    );
    return Tooltip(
      { trigger: button, side: "left" },
      () => L("ig.history.viewDetails"),
    );
  };

  const buildColumns = (): DataTableColumn<HistoryEvent>[] => [
    {
      key: "timestamp",
      header: L("ig.history.col.time"),
      width: 190,
      sortable: true,
      sortValue: (row) => row.timestamp,
      cell: (row) =>
        h(
          "span",
          { class: "ig-history-time", title: formatFullMoment(row.timestamp) },
          formatMoment(row.timestamp),
        ),
    },
    {
      key: "category",
      header: L("ig.history.col.category"),
      width: 120,
      sortable: true,
      sortValue: (row) => row.category,
      cell: (row) =>
        Tag({ variant: CATEGORY_VARIANT[row.category] }, categoryLabel(row.category)),
    },
    {
      key: "action",
      header: L("ig.history.col.action"),
      width: 170,
      sortable: true,
      sortValue: (row) => row.action,
      cell: (row) => actionLabel(row.action),
    },
    {
      key: "summary",
      header: L("ig.history.col.summary"),
      width: 320,
      cell: (row) =>
        h(
          "span",
          { class: "ig-history-summary", title: row.summary },
          row.summary,
        ),
    },
    {
      key: "actor",
      header: L("ig.history.col.actor"),
      width: 190,
      sortable: true,
      sortValue: (row) => row.actor?.name ?? "",
      cell: (row) => {
        const name = row.actor?.name ?? L("ig.history.detail.noActor");
        return h("span", { class: "ig-history-actor" }, [
          Avatar({ alt: name, src: row.actor?.avatar, size: "sm" }),
          h("span", { class: "ig-history-actor-name", title: name }, name),
        ]);
      },
    },
    {
      key: "resource",
      header: L("ig.history.col.resource"),
      width: 200,
      sortable: true,
      sortValue: (row) =>
        `${row.resource?.type ?? ""} ${row.resource?.id ?? ""} ${row.resource?.label ?? ""}`,
      cell: (row) =>
        h(
          "span",
          {
            class: "ig-history-resource",
            title: row.resource ? resourceTechnicalLabel(row) : "",
          },
          resourceLabel(row),
        ),
    },
    {
      key: "source",
      header: L("ig.history.col.source"),
      width: 120,
      sortable: true,
      sortValue: (row) => row.source,
      cell: (row) => Tag({ variant: "outline" }, row.source),
    },
    {
      key: "outcome",
      header: L("ig.history.col.outcome"),
      width: 110,
      sortable: true,
      sortValue: (row) => row.outcome,
      cell: (row) =>
        Tag({ variant: OUTCOME_VARIANT[row.outcome] }, outcomeLabel(row.outcome)),
    },
    {
      key: "severity",
      header: L("ig.history.col.severity"),
      width: 120,
      sortable: true,
      sortValue: (row) => row.severity,
      cell: (row) =>
        Indicator({
          variant: SEVERITY_INDICATOR[row.severity],
          size: "sm",
          label: severityLabel(row.severity),
        }),
    },
    {
      key: "detail",
      header: L("ig.history.col.detail"),
      width: 64,
      align: "center",
      pinned: "right",
      cell: (row) => defineDetailButton(row),
    },
  ];

  const buildTable = (): Element => {
    locale();
    return untrack(() =>
      DataTable<HistoryEvent>({
        columns: buildColumns(),
        rows: () => data()?.events ?? [],
        rowKey: (row) => row.id,
        mode: "virtual",
        size: "sm",
        height: 520,
        pin: ["timestamp"],
        filters: false,
        cellSelection: false,
        select: false,
        loading: () => loading() || refreshing(),
        empty: () => L("ig.history.empty.title"),
        onRowAction: (row) => openEvent(row),
        onSortChange: (state) => {
          const first = state.sorts[0];
          const next: HistorySort = first
            ? { key: first.key as HistorySortKey, dir: first.dir }
            : { key: "timestamp", dir: "desc" };
          const current = sort();
          if (current.key === next.key && current.dir === next.dir) return;
          sort(next);
          reload();
        },
        class: "ig-history-datatable",
      }),
    );
  };

  const skeleton = h("div", { class: "ig-history-skeleton", "aria-label": () => L("ig.history.loading") }, [
    h("div", { class: "ig-history-skeleton-label" }, [
      Spinner({ size: "sm" }),
      h("span", {}, () => L("ig.history.loading")),
    ]),
    ...Array.from({ length: 6 }, () =>
      Skeleton({ class: "ig-history-skeleton-row" }),
    ),
  ]);

  const errorPane = Alert(
    {
      variant: "error",
      title: () => L("ig.history.error.title"),
      description: () => L("ig.history.error.description"),
    },
    Button(
      { variant: "outline", size: "sm", onclick: () => void load() },
      () => L("ig.history.retry"),
    ),
  );

  const emptyPane = () =>
    Empty({
      icon: Icon({ name: "search", size: 28 }),
      title: () => L("ig.history.empty.title"),
      description: () => L("ig.history.empty.description"),
      action: Button(
        { variant: "outline", size: "sm", onclick: clearFilters },
        () => L("ig.history.empty.action"),
      ),
    });

  const showSkeleton = () =>
    loading() && !data() ? "display:block" : "display:none";
  const showError = () => (error() ? "display:block" : "display:none");
  const showEmpty = () => {
    const current = data();
    return !error() && current && current.events.length === 0
      ? "display:block"
      : "display:none";
  };
  const showTable = () => {
    const current = data();
    return !error() && current && current.events.length > 0
      ? "display:block"
      : "display:none";
  };

  const results = h("div", { class: "ig-history-results" }, [
    h("div", { class: "ig-history-state", style: showSkeleton }, skeleton),
    h("div", { class: "ig-history-state", style: showError }, errorPane),
    h("div", { class: "ig-history-state", style: showEmpty }, emptyPane()),
    h("div", { class: "ig-history-table-host", style: showTable }, buildTable),
  ]);

  const resultsFooter = h("div", { class: "ig-history-results-footer" }, [
    h("span", { class: "ig-history-count" }, () => {
      const current = data();
      if (!current || current.total === 0) return "";
      const from = (current.page - 1) * current.pageSize + 1;
      const to = Math.min(current.total, current.page * current.pageSize);
      return L("ig.history.showing", { from, to, total: current.total });
    }),
    () => {
      const current = data();
      if (!current || current.pageCount <= 1) return null;
      return Pagination({
        page: () => data()?.page ?? 1,
        pageCount: () => data()?.pageCount ?? 1,
        onPageChange: (value: number) => {
          page(value);
          void load();
        },
        size: "sm",
      });
    },
  ]);

  /* ------------------------------ Detail drawer ----------------------------- */

  function metaRow(label: string, value: Child): Element {
    return h("div", { class: "ig-history-meta-row" }, [
      h("dt", { class: "ig-history-meta-label" }, label),
      h("dd", { class: "ig-history-meta-value" }, value),
    ]);
  }

  function overviewPane(): Element | null {
    const event = selectedEvent();
    if (!event) return null;
    const actor = event.actor;
    const actorName = actor?.name ?? L("ig.history.detail.noActor");
    const actorSubtitle = actor
      ? [actor.role, actor.email].filter(Boolean).join(" · ")
      : undefined;
    const metaItems: Element[] = [
      metaRow(
        L("ig.history.detail.timestamp"),
        h("time", { datetime: event.timestamp }, formatFullMoment(event.timestamp)),
      ),
      metaRow(L("ig.history.detail.action"), actionLabel(event.action)),
      metaRow(
        L("ig.history.detail.category"),
        Tag({ variant: CATEGORY_VARIANT[event.category] }, categoryLabel(event.category)),
      ),
      metaRow(
        L("ig.history.detail.outcome"),
        Tag({ variant: OUTCOME_VARIANT[event.outcome] }, outcomeLabel(event.outcome)),
      ),
      metaRow(
        L("ig.history.detail.severity"),
        Indicator({
          variant: SEVERITY_INDICATOR[event.severity],
          size: "sm",
          label: severityLabel(event.severity),
        }),
      ),
      metaRow(L("ig.history.detail.source"), event.source),
    ];
    if (event.resource) {
      metaItems.push(
        metaRow(
          L("ig.history.detail.resource"),
          h("span", { class: "ig-history-meta-resource" }, [
            h("span", {}, resourceLabel(event)),
            h("code", { class: "ig-history-code" }, resourceTechnicalLabel(event)),
          ]),
        ),
      );
    }
    metaItems.push(metaRow("ID", h("code", { class: "ig-history-code" }, event.id)));

    const contextItems: Element[] = [];
    if (event.correlationId) {
      const copyButton = Button(
        {
          variant: "ghost",
          size: "icon",
          "aria-label": () => L("ig.history.detail.copyId"),
          onclick: () => void copyText(event.correlationId ?? "", "ig.history.detail.copiedId"),
        },
        Icon({ name: "copy", size: 14 }),
      );
      contextItems.push(
        metaRow(
          L("ig.history.detail.correlationId"),
          h("span", { class: "ig-history-copy-row" }, [
            h("code", { class: "ig-history-code" }, event.correlationId),
            Tooltip({ trigger: copyButton, side: "left" }, () => L("ig.history.detail.copyId")),
          ]),
        ),
      );
    }
    if (event.sessionId) {
      contextItems.push(
        metaRow(L("ig.history.detail.sessionId"), h("code", { class: "ig-history-code" }, event.sessionId)),
      );
    }
    if (event.ip) {
      contextItems.push(metaRow(L("ig.history.detail.ip"), event.ip));
    }
    if (event.userAgent) {
      contextItems.push(
        metaRow(L("ig.history.detail.userAgent"), h("span", { class: "ig-history-ua" }, event.userAgent)),
      );
    }

    const nodes: Child[] = [
      Alert({
        variant: ALERT_VARIANT[event.severity],
        style: "soft",
        title: event.summary,
        description: `${actionLabel(event.action)} · ${event.source}`,
        time: new Date(event.timestamp),
        icon: Icon({ name: CATEGORY_ICON[event.category], size: 18 }),
        class: "ig-history-detail-alert",
      }),
      Item({
        leading: { alt: actorName, src: actor?.avatar, text: actor ? undefined : "—" },
        title: actorName,
        subtitle: actorSubtitle,
        meta: actor?.type ? Tag({ variant: "outline" }, actor.type) : undefined,
        class: "ig-history-detail-actor",
      }),
      Separator(),
      h("section", { class: "ig-history-detail-section" }, [
        h("h4", { class: "ig-history-detail-heading" }, L("ig.history.detail.event")),
        h("dl", { class: "ig-history-meta" }, metaItems),
      ]),
    ];
    if (contextItems.length > 0) {
      nodes.push(
        Separator(),
        h("section", { class: "ig-history-detail-section" }, [
          h("h4", { class: "ig-history-detail-heading" }, L("ig.history.detail.context")),
          h("dl", { class: "ig-history-meta" }, contextItems),
        ]),
      );
    }
    if (event.details && Object.keys(event.details).length > 0) {
      nodes.push(
        Separator(),
        h("section", { class: "ig-history-detail-section" }, [
          h("h4", { class: "ig-history-detail-heading" }, L("ig.history.detail.details")),
          ScrollArea(
            { class: "ig-history-json-scroll", orientation: "both" },
            h("pre", { class: "ig-history-json" }, JSON.stringify(event.details, null, 2)),
          ),
        ]),
      );
    }
    return h("div", { class: "ig-history-detail-pane" }, nodes);
  }

  function changesPane(): Element | null {
    const event = selectedEvent();
    if (!event) return null;
    const changes = event.changes ?? [];
    if (changes.length === 0) {
      return Empty({
        variant: "outline",
        icon: Icon({ name: "file-text", size: 24 }),
        title: L("ig.history.detail.noChanges"),
      });
    }
    const rows = changes.map((change, index) => ({
      id: String(index),
      field: change.field,
      before: formatValue(change.before),
      after: formatValue(change.after),
    }));
    const columns: DataTableColumn<(typeof rows)[number]>[] = [
      { key: "field", header: L("ig.history.detail.field"), width: 170 },
      {
        key: "before",
        header: L("ig.history.detail.before"),
        cell: (row) => h("code", { class: "ig-history-diff" }, row.before),
      },
      {
        key: "after",
        header: L("ig.history.detail.after"),
        cell: (row) => h("code", { class: "ig-history-diff" }, row.after),
      },
    ];
    return DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      mode: "virtual",
      size: "sm",
      height: 280,
      filters: false,
      cellSelection: false,
      select: false,
      class: "ig-history-detail-table",
    });
  }

  function rawPane(): Element | null {
    const event = selectedEvent();
    if (!event) return null;
    const copyButton = Button(
      {
        variant: "outline",
        size: "sm",
        onclick: () =>
          void copyText(JSON.stringify(event, null, 2), "ig.history.detail.copied"),
      },
      [Icon({ name: "copy", size: 14 }), () => L("ig.history.detail.copy")],
    );
    return h("div", { class: "ig-history-raw-pane" }, [
      Toolbar({ class: "ig-history-raw-toolbar" }, [
        Tooltip({ trigger: copyButton, side: "bottom" }, () => L("ig.history.detail.copy")),
      ]),
      ScrollArea(
        { class: "ig-history-json-scroll", orientation: "both" },
        h("pre", { class: "ig-history-json" }, JSON.stringify(event, null, 2)),
      ),
    ]);
  }

  const detailTabs = Tabs({
    value: drawerTab,
    onValueChange: (value: string) => drawerTab(value),
    variant: "line",
    class: "ig-history-detail-tabs",
    items: [
      {
        value: "overview",
        label: () => L("ig.history.detail.overview"),
        content: h("div", { class: "ig-history-pane-host" }, () => overviewPane()),
      },
      {
        value: "changes",
        label: () => L("ig.history.detail.changes"),
        content: h("div", { class: "ig-history-pane-host" }, () => changesPane()),
      },
      {
        value: "raw",
        label: () => L("ig.history.detail.raw"),
        content: h("div", { class: "ig-history-pane-host" }, () => rawPane()),
      },
    ],
  });

  const detailDrawer = Drawer(
    {
      open: drawerOpen,
      onOpenChange: (open: boolean) => drawerOpen(open),
      side: "right",
      title: () => L("ig.history.detail.title"),
      description: () => selectedEvent()?.summary ?? "",
      class: "ig-history-drawer",
      footer: Button(
        { variant: "outline", onclick: () => drawerOpen(false) },
        () => t("ig.close")(),
      ),
    },
    detailTabs,
  );

  /* -------------------------------- Header --------------------------------- */

  const refreshButton = Button(
    {
      variant: "outline",
      size: "icon",
      "aria-label": () => L("ig.history.refresh"),
      onclick: () => void load(),
    },
    () =>
      refreshing() || loading()
        ? Spinner({ size: "sm" })
        : Icon({ name: "rotate-cw", size: 16 }),
  );

  const liveSwitch = Switch({
    checked: live,
    onCheckedChange: (value: boolean) => {
      if (!canLive) return;
      live(value);
      if (value) void load(false, { silent: true });
    },
    disabled: !canLive,
    "aria-label": () => L("ig.history.live"),
  });

  const header = h("header", { class: "ig-history-header" }, [
    h("div", { class: "ig-history-heading" }, [
      h("span", { class: "ig-history-heading-icon" }, Icon({ name: "list", size: 20 })),
      h("div", { class: "ig-history-heading-text" }, [
        h("h2", { class: "ig-history-title" }, title ?? (() => L("ig.history.title"))),
        h("p", { class: "ig-history-subtitle" }, subtitle ?? (() => L("ig.history.subtitle"))),
      ]),
    ]),
    Toolbar(
      {
        class: "ig-history-actions",
        role: "toolbar",
        "aria-label": () => L("ig.history.title"),
      },
      [
        h("div", { class: "ig-history-live-control" }, [
          Indicator({
            variant: () => (live() && canLive ? "success" : "neutral"),
            size: "sm",
            pulse: () => live() && canLive,
            label: () =>
              live() && canLive
                ? L("ig.history.live")
                : canLive
                  ? L("ig.history.paused")
                  : L("ig.history.static"),
          }),
          Tooltip({ trigger: liveSwitch, side: "bottom" }, () => L("ig.history.liveHint")),
        ]),
        Tooltip(
          { trigger: refreshButton, side: "bottom" },
          () => L("ig.history.refresh"),
        ),
        DropdownMenu({
          trigger: Button(
            { variant: "outline", size: "sm" },
            [Icon({ name: "download", size: 14 }), () => L("ig.history.export")],
          ),
          align: "end",
          items: [
            {
              label: () => L("ig.history.exportCsv"),
              onSelect: () => void exportEvents("csv"),
            },
            {
              label: () => L("ig.history.exportXlsx"),
              onSelect: () => void exportEvents("xlsx"),
            },
          ],
        }),
      ],
    ),
  ]);

  /* --------------------------------- Root ---------------------------------- */

  const root = h(
    "div",
    {
      class: () =>
        cn(
          "ig-history",
          typeof cls === "function" ? cls() : cls,
        ),
    },
    [
      header,
      stats,
      filters,
      h("section", { class: "ig-history-panel", "aria-label": () => L("ig.history.title") }, [
        results,
        resultsFooter,
      ]),
      detailDrawer,
    ],
  ) as HTMLElement;

  let unsubscribe: (() => void) | null = null;
  if (gateway.subscribe) {
    unsubscribe = gateway.subscribe(() => {
      if (!live()) return;
      void load(false, { silent: true });
    });
  }

  onCleanup(root, () => {
    clearTimeout(searchTimer);
    unsubscribe?.();
  });

  void load(true);
  return root;
}
