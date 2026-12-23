/**
 * History — audit trail of access, database writes, user actions and system
 * activity. The model is intentionally transport-agnostic: a gateway returns
 * filtered pages and facets, and the UI never knows where events come from.
 */

export type HistoryDate = string | number | Date;

export const HISTORY_CATEGORIES = ["access", "data", "action", "system"] as const;
export type HistoryCategory = (typeof HISTORY_CATEGORIES)[number];

export const HISTORY_OUTCOMES = ["success", "denied", "failure"] as const;
export type HistoryOutcome = (typeof HISTORY_OUTCOMES)[number];

export const HISTORY_SEVERITIES = ["info", "warning", "critical"] as const;
export type HistorySeverity = (typeof HISTORY_SEVERITIES)[number];

export const HISTORY_SORT_KEYS = [
  "timestamp",
  "category",
  "action",
  "actor",
  "resource",
  "source",
  "outcome",
  "severity",
] as const;
export type HistorySortKey = (typeof HISTORY_SORT_KEYS)[number];
export type HistorySortDir = "asc" | "desc";

export type HistoryActorType = "user" | "service" | "system";

export interface HistoryActor {
  id: string;
  name: string;
  email?: string;
  role?: string;
  avatar?: string;
  type?: HistoryActorType;
}

export interface HistoryResource {
  /** Table, entity, route or module touched by the event. */
  type: string;
  id?: string;
  label?: string;
}

export interface HistoryChange {
  field: string;
  before?: unknown;
  after?: unknown;
}

export interface HistoryEventInput {
  id: string;
  timestamp: HistoryDate;
  category: HistoryCategory;
  action: string;
  outcome?: HistoryOutcome;
  severity?: HistorySeverity;
  actor?: HistoryActor | null;
  source?: string;
  resource?: HistoryResource | null;
  summary: string;
  details?: Record<string, unknown>;
  changes?: HistoryChange[];
  ip?: string;
  userAgent?: string;
  sessionId?: string;
  correlationId?: string;
}

export interface HistoryEvent {
  id: string;
  /** ISO 8601 timestamp. */
  timestamp: string;
  category: HistoryCategory;
  action: string;
  outcome: HistoryOutcome;
  severity: HistorySeverity;
  actor: HistoryActor | null;
  source: string;
  resource: HistoryResource | null;
  summary: string;
  details?: Record<string, unknown>;
  changes?: HistoryChange[];
  ip?: string;
  userAgent?: string;
  sessionId?: string;
  correlationId?: string;
}

export interface HistorySort {
  key: HistorySortKey;
  dir: HistorySortDir;
}

export interface HistoryQuery {
  text?: string;
  /** Single category filter. `undefined` means all categories. */
  category?: HistoryCategory;
  /** Multi-value alternative to `category`; both are combined with AND. */
  categories?: HistoryCategory[];
  actions?: string[];
  outcomes?: HistoryOutcome[];
  severities?: HistorySeverity[];
  sources?: string[];
  actorIds?: string[];
  resourceTypes?: string[];
  from?: HistoryDate | null;
  to?: HistoryDate | null;
  sort?: HistorySort;
  /** 1-based page number. Default 1. */
  page?: number;
  /** Rows per page. Default 20. */
  pageSize?: number;
}

export interface HistoryFacetCount {
  value: string;
  count: number;
}

export interface HistoryActorFacet {
  id: string;
  name: string;
  email?: string;
  role?: string;
  avatar?: string;
  type?: HistoryActorType;
  count: number;
}

export interface HistoryFacets {
  total: number;
  categories: Record<HistoryCategory, number>;
  outcomes: Record<HistoryOutcome, number>;
  severities: Record<HistorySeverity, number>;
  sources: HistoryFacetCount[];
  actions: HistoryFacetCount[];
  resourceTypes: HistoryFacetCount[];
  actors: HistoryActorFacet[];
}

export interface HistoryPage {
  events: HistoryEvent[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  facets: HistoryFacets;
}

export interface HistoryGateway {
  load(query: HistoryQuery, signal?: AbortSignal): Promise<HistoryPage>;
  /** Optional live source. Called whenever new activity is appended. */
  subscribe?(listener: () => void): () => void;
}

export function toHistoryMs(value: HistoryDate): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  return Date.parse(value);
}

/** Fill defaults and normalize the timestamp to ISO 8601. */
export function normalizeHistoryEvent(input: HistoryEventInput): HistoryEvent {
  const timestamp = new Date(toHistoryMs(input.timestamp));
  const outcome = input.outcome ?? "success";
  const severity =
    input.severity ?? (outcome === "failure" || outcome === "denied" ? "warning" : "info");
  return {
    id: input.id,
    timestamp: Number.isNaN(timestamp.getTime())
      ? new Date().toISOString()
      : timestamp.toISOString(),
    category: input.category,
    action: input.action,
    outcome,
    severity,
    actor: input.actor ?? null,
    source: input.source ?? "app",
    resource: input.resource ?? null,
    summary: input.summary,
    ...(input.details ? { details: input.details } : {}),
    ...(input.changes ? { changes: input.changes } : {}),
    ...(input.ip ? { ip: input.ip } : {}),
    ...(input.userAgent ? { userAgent: input.userAgent } : {}),
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(input.correlationId ? { correlationId: input.correlationId } : {}),
  };
}

function includesValue<T extends string>(
  allowed: readonly T[] | undefined,
  value: T,
): boolean {
  return !allowed || allowed.length === 0 || allowed.includes(value);
}

function historyHaystack(event: HistoryEvent): string {
  const parts: (string | undefined)[] = [
    event.id,
    event.action,
    event.summary,
    event.source,
    event.actor?.id,
    event.actor?.name,
    event.actor?.email,
    event.actor?.role,
    event.resource?.type,
    event.resource?.id,
    event.resource?.label,
    event.ip,
    event.sessionId,
    event.correlationId,
  ];
  return parts.filter(Boolean).join(" ").toLowerCase();
}

export function historyMatchesQuery(
  event: HistoryEvent,
  query: HistoryQuery,
): boolean {
  if (query.category && event.category !== query.category) return false;
  if (!includesValue(query.categories, event.category)) return false;
  if (!includesValue(query.actions, event.action)) return false;
  if (!includesValue(query.outcomes, event.outcome)) return false;
  if (!includesValue(query.severities, event.severity)) return false;
  if (!includesValue(query.sources, event.source)) return false;
  if (!includesValue(query.resourceTypes, event.resource?.type ?? "")) return false;
  if (
    query.actorIds &&
    query.actorIds.length > 0 &&
    (!event.actor || !query.actorIds.includes(event.actor.id))
  ) {
    return false;
  }
  const ms = toHistoryMs(event.timestamp);
  if (query.from != null) {
    const from = toHistoryMs(query.from);
    if (!Number.isNaN(from) && ms < from) return false;
  }
  if (query.to != null) {
    const to = toHistoryMs(query.to);
    if (!Number.isNaN(to) && ms > to) return false;
  }
  const text = query.text?.trim().toLowerCase();
  if (text) {
    const haystack = `${historyHaystack(event)} ${JSON.stringify(event.details ?? {})} ${JSON.stringify(event.changes ?? [])}`.toLowerCase();
    if (!haystack.includes(text)) return false;
  }
  return true;
}

export function filterHistoryEvents<T extends HistoryEvent>(
  events: T[],
  query: HistoryQuery,
): T[] {
  return events.filter((event) => historyMatchesQuery(event, query));
}

function sortValue(event: HistoryEvent, key: HistorySortKey): string | number {
  switch (key) {
    case "timestamp":
      return toHistoryMs(event.timestamp);
    case "category":
      return event.category;
    case "action":
      return event.action;
    case "actor":
      return event.actor?.name ?? "";
    case "resource":
      return `${event.resource?.type ?? ""} ${event.resource?.id ?? ""} ${event.resource?.label ?? ""}`.trim();
    case "source":
      return event.source;
    case "outcome":
      return event.outcome;
    case "severity":
      return event.severity;
  }
}

export function sortHistoryEvents<T extends HistoryEvent>(
  events: T[],
  sort: HistorySort = { key: "timestamp", dir: "desc" },
): T[] {
  const dir = sort.dir === "asc" ? 1 : -1;
  return [...events].sort((a, b) => {
    const va = sortValue(a, sort.key);
    const vb = sortValue(b, sort.key);
    let cmp: number;
    if (typeof va === "number" && typeof vb === "number") cmp = va - vb;
    else cmp = String(va).localeCompare(String(vb), undefined, { sensitivity: "base", numeric: true });
    if (cmp !== 0) return cmp * dir;
    // Deterministic fallback: newest first, then id.
    const time = toHistoryMs(b.timestamp) - toHistoryMs(a.timestamp);
    if (time !== 0) return time;
    return a.id.localeCompare(b.id);
  });
}

export function emptyHistoryFacets(): HistoryFacets {
  return {
    total: 0,
    categories: { access: 0, data: 0, action: 0, system: 0 },
    outcomes: { success: 0, denied: 0, failure: 0 },
    severities: { info: 0, warning: 0, critical: 0 },
    sources: [],
    actions: [],
    resourceTypes: [],
    actors: [],
  };
}

export function buildHistoryFacets(events: HistoryEvent[]): HistoryFacets {
  const facets = emptyHistoryFacets();
  facets.total = events.length;
  const sources = new Map<string, number>();
  const actions = new Map<string, number>();
  const resourceTypes = new Map<string, number>();
  const actors = new Map<string, HistoryActorFacet>();

  for (const event of events) {
    facets.categories[event.category]++;
    facets.outcomes[event.outcome]++;
    facets.severities[event.severity]++;
    sources.set(event.source, (sources.get(event.source) ?? 0) + 1);
    actions.set(event.action, (actions.get(event.action) ?? 0) + 1);
    if (event.resource?.type) {
      resourceTypes.set(event.resource.type, (resourceTypes.get(event.resource.type) ?? 0) + 1);
    }
    if (event.actor) {
      const current = actors.get(event.actor.id);
      if (current) current.count++;
      else {
        actors.set(event.actor.id, {
          ...event.actor,
          count: 1,
        });
      }
    }
  }

  const toCounts = (map: Map<string, number>): HistoryFacetCount[] =>
    [...map.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  facets.sources = toCounts(sources);
  facets.actions = toCounts(actions);
  facets.resourceTypes = toCounts(resourceTypes);
  facets.actors = [...actors.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  return facets;
}

export function queryHistoryEvents(
  events: HistoryEvent[],
  query: HistoryQuery = {},
): HistoryPage {
  const filtered = filterHistoryEvents(events, query);
  const sorted = sortHistoryEvents(filtered, query.sort);
  const pageSize = Math.max(1, Math.floor(query.pageSize ?? 20));
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, Math.floor(query.page ?? 1)));
  const start = (page - 1) * pageSize;
  return {
    events: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page,
    pageSize,
    pageCount,
    facets: buildHistoryFacets(events),
  };
}
