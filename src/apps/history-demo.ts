import {
  normalizeHistoryEvent,
  queryHistoryEvents,
} from "./history-model.ts";
import type {
  HistoryEvent,
  HistoryEventInput,
  HistoryGateway,
  HistoryPage,
  HistoryQuery,
} from "./history-model.ts";

export interface InMemoryHistoryOptions {
  events?: HistoryEventInput[];
  clock?: () => Date;
  /** Simulated gateway latency in ms. Default 0. */
  latency?: number;
  /** Maximum accepted page size. Default 500. */
  maxPageSize?: number;
}

const abortError = (): Error => {
  const error = new Error("History request aborted");
  error.name = "AbortError";
  return error;
};

/**
 * In-memory audit log used by the demo, tests and prototypes. It implements
 * the same gateway contract a real HTTP/SSE backend will provide.
 */
export class InMemoryHistoryService {
  private events: HistoryEvent[];
  private readonly listeners = new Set<() => void>();
  private readonly clock: () => Date;
  private readonly latency: number;
  private readonly maxPageSize: number;

  constructor(options: InMemoryHistoryOptions = {}) {
    this.events = (options.events ?? []).map(normalizeHistoryEvent);
    this.clock = options.clock ?? (() => new Date());
    this.latency = Math.max(0, options.latency ?? 0);
    this.maxPageSize = Math.max(1, options.maxPageSize ?? 500);
  }

  /** Append a new event and notify live subscribers. */
  append(input: HistoryEventInput): HistoryEvent {
    const event = normalizeHistoryEvent(input);
    this.events = [event, ...this.events];
    for (const listener of [...this.listeners]) listener();
    return event;
  }

  list(): HistoryEvent[] {
    return [...this.events];
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  gateway(): HistoryGateway {
    return {
      load: (query, signal) => this.load(query, signal),
      subscribe: (listener) => this.subscribe(listener),
    };
  }

  private load(query: HistoryQuery = {}, signal?: AbortSignal): Promise<HistoryPage> {
    const safeQuery: HistoryQuery = {
      ...query,
      pageSize: Math.min(this.maxPageSize, query.pageSize ?? 20),
    };
    const result = queryHistoryEvents(this.events, safeQuery);
    if (this.latency === 0) {
      if (signal?.aborted) return Promise.reject(abortError());
      return Promise.resolve(result);
    }
    return new Promise<HistoryPage>((resolve, reject) => {
      if (signal?.aborted) {
        reject(abortError());
        return;
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve(queryHistoryEvents(this.events, safeQuery));
      }, this.latency);
      const onAbort = () => {
        clearTimeout(timer);
        reject(abortError());
      };
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }
}

export interface HistoryDemoOptions {
  now?: Date | number;
  /** Fake gateway latency in ms. Default 120. */
  latency?: number;
}

export interface HistoryDemo {
  service: InMemoryHistoryService;
  gateway: HistoryGateway;
  /** Timestamp used as "now" for the fixture. */
  now: number;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const ACTORS = {
  mara: {
    id: "u-mara",
    name: "Mara Vidal",
    email: "mara@acme.studio",
    role: "Admin",
    type: "user",
  },
  ana: {
    id: "u-ana",
    name: "Ana López",
    email: "ana@acme.studio",
    role: "Editor",
    type: "user",
  },
  leo: {
    id: "u-leo",
    name: "Leo Martín",
    email: "leo@acme.studio",
    role: "Support",
    type: "user",
  },
  billing: {
    id: "svc-billing",
    name: "Billing worker",
    type: "service",
  },
  system: {
    id: "system",
    name: "System",
    type: "system",
  },
} as const;

function buildFixture(now: number): HistoryEventInput[] {
  const at = (msAgo: number): string => new Date(now - msAgo).toISOString();
  const desktop = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15";
  const mobile = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15";

  return [
    {
      id: "evt-1042",
      timestamp: at(4 * MIN),
      category: "access",
      action: "login",
      actor: ACTORS.mara,
      source: "Portal",
      resource: { type: "sessions", id: "sess-8f2a", label: "Web session" },
      summary: "Mara Vidal signed in from Chrome on macOS",
      ip: "83.56.14.201",
      userAgent: desktop,
      sessionId: "sess-8f2a",
      correlationId: "req-9f1a2c",
      details: { method: "password+2fa", remember: true },
    },
    {
      id: "evt-1041",
      timestamp: at(9 * MIN),
      category: "action",
      action: "export",
      actor: ACTORS.ana,
      source: "CRM",
      resource: { type: "customers", id: "export-204", label: "customers.csv" },
      summary: "Ana López exported 128 customer records",
      correlationId: "req-9f1a2b",
      details: { format: "csv", rows: 128, query: "country=ES" },
    },
    {
      id: "evt-1040",
      timestamp: at(16 * MIN),
      category: "data",
      action: "update",
      actor: ACTORS.mara,
      source: "Billing",
      resource: { type: "invoices", id: "INV-2048", label: "Invoice INV-2048" },
      summary: "Invoice INV-2048 marked as paid",
      changes: [
        { field: "status", before: "pending", after: "paid" },
        { field: "paidAt", before: null, after: at(16 * MIN) },
        { field: "amount", before: 1240, after: 1240 },
      ],
      correlationId: "req-9f1a28",
      details: { gateway: "stripe", currency: "EUR" },
    },
    {
      id: "evt-1039",
      timestamp: at(22 * MIN),
      category: "access",
      action: "login_failed",
      outcome: "denied",
      severity: "warning",
      actor: { id: "unknown", name: "Unknown user", type: "user" },
      source: "Portal",
      resource: { type: "sessions", label: "Web session" },
      summary: "Failed sign-in for admin@acme.studio",
      ip: "185.220.101.34",
      details: { attempts: 3, reason: "invalid_password" },
      correlationId: "req-9f1a24",
    },
    {
      id: "evt-1038",
      timestamp: at(35 * MIN),
      category: "action",
      action: "permission_change",
      severity: "warning",
      actor: ACTORS.mara,
      source: "Admin",
      resource: { type: "users", id: "u-leo", label: "Leo Martín" },
      summary: "Leo Martín permissions updated",
      changes: [
        { field: "role", before: "Support", after: "Support lead" },
        { field: "permissions", before: ["tickets:read"], after: ["tickets:read", "tickets:manage"] },
      ],
      correlationId: "req-9f1a1d",
    },
    {
      id: "evt-1037",
      timestamp: at(48 * MIN),
      category: "data",
      action: "insert",
      actor: ACTORS.leo,
      source: "CRM",
      resource: { type: "customers", id: "CUS-1092", label: "Northwind Traders" },
      summary: "Customer CUS-1092 created",
      details: {
        record: {
          id: "CUS-1092",
          name: "Northwind Traders",
          email: "billing@northwind.example",
          country: "ES",
        },
      },
      correlationId: "req-9f1a14",
    },
    {
      id: "evt-1036",
      timestamp: at(70 * MIN),
      category: "action",
      action: "settings_update",
      actor: ACTORS.ana,
      source: "Admin",
      resource: { type: "settings", id: "org", label: "Organization settings" },
      summary: "Organization settings updated",
      changes: [
        { field: "notifications.digest", before: "weekly", after: "daily" },
        { field: "security.sessionMinutes", before: 480, after: 240 },
      ],
      correlationId: "req-9f1a06",
    },
    {
      id: "evt-1035",
      timestamp: at(95 * MIN),
      category: "data",
      action: "delete",
      severity: "warning",
      actor: ACTORS.mara,
      source: "Billing",
      resource: { type: "orders", id: "ORD-7741", label: "Draft order ORD-7741" },
      summary: "Deleted draft order ORD-7741",
      details: { reason: "duplicated", softDelete: false },
      correlationId: "req-9f19f5",
    },
    {
      id: "evt-1034",
      timestamp: at(120 * MIN),
      category: "access",
      action: "logout",
      actor: ACTORS.leo,
      source: "Portal",
      resource: { type: "sessions", id: "sess-41bb", label: "Support session" },
      summary: "Leo Martín signed out",
      ip: "83.56.14.87",
      userAgent: desktop,
      sessionId: "sess-41bb",
      correlationId: "req-9f19dc",
    },
    {
      id: "evt-1033",
      timestamp: at(150 * MIN),
      category: "system",
      action: "webhook_failed",
      outcome: "failure",
      severity: "critical",
      actor: ACTORS.system,
      source: "API",
      resource: { type: "webhooks", id: "hook-invoices", label: "Invoice webhook" },
      summary: "Webhook hook-invoices failed with HTTP 502",
      details: { attempt: 4, status: 502, endpoint: "https://hooks.acme.studio/invoices" },
      correlationId: "req-9f19b8",
    },
    {
      id: "evt-1032",
      timestamp: at(190 * MIN),
      category: "data",
      action: "bulk_update",
      severity: "warning",
      actor: ACTORS.billing,
      source: "Billing",
      resource: { type: "invoices", id: "batch-2026-12", label: "December invoices" },
      summary: "34 invoices updated in bulk",
      changes: [{ field: "status", before: "draft", after: "issued" }],
      details: { affected: 34, dryRun: false },
      correlationId: "req-9f1992",
    },
    {
      id: "evt-1031",
      timestamp: at(240 * MIN),
      category: "action",
      action: "token_create",
      severity: "warning",
      actor: ACTORS.ana,
      source: "Admin",
      resource: { type: "api_tokens", id: "tok-ci", label: "CI pipeline" },
      summary: "API token created for CI pipeline",
      details: { scopes: ["invoices:read"], expiresInDays: 90 },
      correlationId: "req-9f195e",
    },
    {
      id: "evt-1030",
      timestamp: at(300 * MIN),
      category: "access",
      action: "password_change",
      actor: ACTORS.mara,
      source: "Portal",
      resource: { type: "users", id: "u-mara", label: "Mara Vidal" },
      summary: "Mara Vidal changed their password",
      ip: "83.56.14.201",
      sessionId: "sess-8f2a",
      correlationId: "req-9f1922",
    },
    {
      id: "evt-1029",
      timestamp: at(360 * MIN),
      category: "system",
      action: "backup",
      actor: ACTORS.system,
      source: "Backups",
      resource: { type: "backups", id: "backup-2026-12-22", label: "Nightly backup" },
      summary: "Nightly database backup completed",
      details: { sizeMb: 842, durationSec: 74, region: "eu-west-1" },
      correlationId: "req-9f18e4",
    },
    {
      id: "evt-1028",
      timestamp: at(8 * HOUR),
      category: "action",
      action: "invite",
      actor: ACTORS.leo,
      source: "Admin",
      resource: { type: "users", id: "invite-77", label: "new.teammate@acme.studio" },
      summary: "Invitation sent to new.teammate@acme.studio",
      details: { role: "Support" },
      correlationId: "req-9f1748",
    },
    {
      id: "evt-1027",
      timestamp: at(10 * HOUR),
      category: "data",
      action: "update",
      actor: ACTORS.ana,
      source: "CRM",
      resource: { type: "customers", id: "CUS-1044", label: "Harbor Logistics" },
      summary: "Customer owner reassigned",
      changes: [{ field: "ownerId", before: "u-leo", after: "u-ana" }],
      correlationId: "req-9f16b2",
    },
    {
      id: "evt-1026",
      timestamp: at(12 * HOUR),
      category: "access",
      action: "login",
      actor: ACTORS.ana,
      source: "Portal",
      resource: { type: "sessions", id: "sess-7c0e", label: "Web session" },
      summary: "Ana López signed in from Firefox on Windows",
      ip: "88.12.40.9",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
      sessionId: "sess-7c0e",
      correlationId: "req-9f15e0",
    },
    {
      id: "evt-1025",
      timestamp: at(14 * HOUR),
      category: "system",
      action: "job_run",
      actor: ACTORS.system,
      source: "Scheduler",
      resource: { type: "jobs", id: "nightly-sync", label: "Nightly CRM sync" },
      summary: "Nightly CRM sync finished",
      details: { rows: 1402, durationSec: 18, trigger: "cron" },
      correlationId: "req-9f1532",
    },
    {
      id: "evt-1024",
      timestamp: at(16 * HOUR),
      category: "action",
      action: "report_generate",
      actor: ACTORS.leo,
      source: "Reports",
      resource: { type: "reports", id: "revenue-q4", label: "Q4 revenue report" },
      summary: "Q4 revenue report generated as PDF",
      details: { format: "pdf", pages: 12 },
      correlationId: "req-9f1498",
    },
    {
      id: "evt-1023",
      timestamp: at(18 * HOUR),
      category: "access",
      action: "session_revoked",
      severity: "warning",
      actor: ACTORS.mara,
      source: "Admin",
      resource: { type: "sessions", id: "sess-0d12", label: "Old browser session" },
      summary: "Session sess-0d12 revoked by an administrator",
      details: { reason: "suspicious_activity" },
      correlationId: "req-9f13f0",
    },
    {
      id: "evt-1022",
      timestamp: at(22 * HOUR),
      category: "data",
      action: "insert",
      actor: ACTORS.mara,
      source: "Billing",
      resource: { type: "invoices", id: "INV-2049", label: "Invoice INV-2049" },
      summary: "Invoice INV-2049 created",
      details: { amount: 860, currency: "EUR", customerId: "CUS-1044" },
      correlationId: "req-9f11a8",
    },
    {
      id: "evt-1021",
      timestamp: at(25 * HOUR),
      category: "system",
      action: "cleanup",
      actor: ACTORS.system,
      source: "Scheduler",
      resource: { type: "retention", id: "logs", label: "Log retention policy" },
      summary: "Retention cleanup removed 412 expired records",
      details: { removed: 412, policy: "90d" },
      correlationId: "req-9f0f1a",
    },
    {
      id: "evt-1020",
      timestamp: at(30 * HOUR),
      category: "access",
      action: "login_failed",
      outcome: "denied",
      severity: "warning",
      actor: { id: "unknown", name: "Unknown user", type: "user" },
      source: "Portal",
      resource: { type: "sessions", label: "Web session" },
      summary: "Failed sign-in for ana@acme.studio",
      ip: "45.155.205.233",
      details: { attempts: 1, reason: "unknown_device" },
      correlationId: "req-9f0b44",
    },
    {
      id: "evt-1019",
      timestamp: at(35 * HOUR),
      category: "data",
      action: "update",
      actor: ACTORS.leo,
      source: "CRM",
      resource: { type: "customers", id: "CUS-1010", label: "Solstice Studio" },
      summary: "Customer phone updated",
      changes: [{ field: "phone", before: "+34 600 000 111", after: "+34 600 000 222" }],
      correlationId: "req-9f07a0",
    },
    {
      id: "evt-1018",
      timestamp: at(43 * HOUR),
      category: "action",
      action: "download",
      actor: ACTORS.ana,
      source: "Reports",
      resource: { type: "reports", id: "october-close", label: "October close" },
      summary: "October close report downloaded",
      details: { format: "xlsx", sizeKb: 184 },
      correlationId: "req-9f020c",
    },
    {
      id: "evt-1017",
      timestamp: at(56 * HOUR),
      category: "action",
      action: "permission_change",
      severity: "warning",
      actor: ACTORS.mara,
      source: "Admin",
      resource: { type: "users", id: "u-ana", label: "Ana López" },
      summary: "Ana López role changed",
      changes: [{ field: "role", before: "Editor", after: "Manager" }],
      correlationId: "req-9ef9a4",
    },
    {
      id: "evt-1016",
      timestamp: at(65 * HOUR),
      category: "access",
      action: "login",
      actor: ACTORS.leo,
      source: "Portal",
      resource: { type: "sessions", id: "sess-41bb", label: "Support session" },
      summary: "Leo Martín signed in from Safari on iPhone",
      ip: "83.56.14.87",
      userAgent: mobile,
      sessionId: "sess-41bb",
      correlationId: "req-9ef3d8",
    },
    {
      id: "evt-1015",
      timestamp: at(72 * HOUR),
      category: "data",
      action: "delete",
      outcome: "failure",
      severity: "critical",
      actor: ACTORS.leo,
      source: "CRM",
      resource: { type: "customers", id: "CUS-0998", label: "Pine & Co" },
      summary: "Failed to delete customer CUS-0998",
      details: { error: "FK_CONSTRAINT", constraint: "invoices_customer_id_fkey" },
      correlationId: "req-9eed1a",
    },
    {
      id: "evt-1014",
      timestamp: at(84 * HOUR),
      category: "system",
      action: "webhook_retry",
      actor: ACTORS.system,
      source: "API",
      resource: { type: "webhooks", id: "hook-invoices", label: "Invoice webhook" },
      summary: "Webhook hook-invoices delivered on retry 5",
      details: { attempt: 5, status: 200 },
      correlationId: "req-9ee712",
    },
  ];
}

/**
 * Ready-to-render fixture with realistic access, database, user-action and
 * system events. It lives in memory and can append events to exercise live mode.
 */
export function createHistoryDemo(options: HistoryDemoOptions = {}): HistoryDemo {
  const now =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === "number"
        ? options.now
        : Date.now();
  const service = new InMemoryHistoryService({
    events: buildFixture(now),
    clock: () => new Date(now),
    latency: options.latency ?? 120,
  });
  return { service, gateway: service.gateway(), now };
}
