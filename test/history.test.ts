import { describe, expect, test } from "bun:test";
import {
  buildHistoryFacets,
  filterHistoryEvents,
  historyMatchesQuery,
  normalizeHistoryEvent,
  queryHistoryEvents,
  sortHistoryEvents,
  toHistoryMs,
} from "../src/apps/history-model.ts";
import type { HistoryEvent, HistoryEventInput } from "../src/apps/history-model.ts";
import { InMemoryHistoryService, createHistoryDemo } from "../src/apps/history-demo.ts";

const T0 = Date.parse("2026-12-23T10:00:00Z");
const MIN = 60 * 1000;

const input = (patch: Partial<HistoryEventInput> = {}): HistoryEventInput => ({
  id: "evt-1",
  timestamp: T0,
  category: "action",
  action: "update",
  actor: { id: "u-1", name: "Mara Vidal", email: "mara@example.com" },
  source: "CRM",
  resource: { type: "customers", id: "CUS-1", label: "Acme" },
  summary: "Customer updated",
  ...patch,
});

const event = (patch: Partial<HistoryEventInput> = {}): HistoryEvent =>
  normalizeHistoryEvent(input(patch));

describe("history model helpers", () => {
  test("normalizes defaults and timestamps", () => {
    const access = normalizeHistoryEvent(
      input({
        timestamp: T0,
        category: "access",
        action: "login_failed",
        outcome: "denied",
      }),
    );
    expect(access.timestamp).toBe(new Date(T0).toISOString());
    expect(access.outcome).toBe("denied");
    expect(access.severity).toBe("warning");
    expect(access.actor).toEqual({ id: "u-1", name: "Mara Vidal", email: "mara@example.com" });
    expect(access.source).toBe("CRM");

    const plain = event({ source: undefined, actor: undefined as any, resource: undefined });
    expect(plain.outcome).toBe("success");
    expect(plain.severity).toBe("info");
    expect(plain.actor).toBeNull();
    expect(plain.resource).toBeNull();
  });

  test("filters by text, category, severity, outcome, actor, action, source, resource and date", () => {
    const events = [
      event({ id: "a", timestamp: T0 - 3 * MIN, category: "access", action: "login" }),
      event({
        id: "b",
        timestamp: T0 - 2 * MIN,
        category: "data",
        action: "delete",
        outcome: "failure",
        severity: "critical",
        source: "Billing",
        resource: { type: "invoices", id: "INV-1" },
        summary: "Invoice deleted",
      }),
      event({
        id: "c",
        timestamp: T0 - MIN,
        category: "system",
        action: "backup",
        actor: { id: "system", name: "System" },
        source: "Backups",
      }),
    ];

    expect(filterHistoryEvents(events, { category: "data" }).map((e) => e.id)).toEqual(["b"]);
    expect(filterHistoryEvents(events, { categories: ["access", "system"] }).map((e) => e.id)).toEqual(["a", "c"]);
    expect(filterHistoryEvents(events, { severities: ["critical"] }).map((e) => e.id)).toEqual(["b"]);
    expect(filterHistoryEvents(events, { outcomes: ["failure"] }).map((e) => e.id)).toEqual(["b"]);
    expect(filterHistoryEvents(events, { actorIds: ["system"] }).map((e) => e.id)).toEqual(["c"]);
    expect(filterHistoryEvents(events, { actions: ["login", "backup"] }).map((e) => e.id)).toEqual(["a", "c"]);
    expect(filterHistoryEvents(events, { sources: ["Billing"] }).map((e) => e.id)).toEqual(["b"]);
    expect(filterHistoryEvents(events, { resourceTypes: ["invoices"] }).map((e) => e.id)).toEqual(["b"]);
    expect(filterHistoryEvents(events, { text: "invoice" }).map((e) => e.id)).toEqual(["b"]);
    expect(filterHistoryEvents(events, { text: "mara@example" }).map((e) => e.id)).toEqual(["a", "b"]);
    expect(
      filterHistoryEvents(events, { from: T0 - 2 * MIN, to: T0 - 2 * MIN }).map((e) => e.id),
    ).toEqual(["b"]);
    expect(historyMatchesQuery(events[0]!, { from: T0 - 2 * MIN })).toBe(false);
  });

  test("sorts and paginates with deterministic tie-breaks", () => {
    const events = [
      event({ id: "old", timestamp: T0 - 2 * MIN }),
      event({ id: "new", timestamp: T0 - MIN }),
      event({ id: "mid", timestamp: T0 - 2 * MIN }),
    ];
    const newest = sortHistoryEvents(events);
    expect(newest.map((e) => e.id)).toEqual(["new", "mid", "old"]);
    const oldest = sortHistoryEvents(events, { key: "timestamp", dir: "asc" });
    expect(oldest.map((e) => e.id)).toEqual(["mid", "old", "new"]);

    const page1 = queryHistoryEvents(events, { page: 1, pageSize: 2 });
    expect(page1.events.map((e) => e.id)).toEqual(["new", "mid"]);
    expect(page1.total).toBe(3);
    expect(page1.pageCount).toBe(2);
    const page2 = queryHistoryEvents(events, { page: 2, pageSize: 2 });
    expect(page2.events.map((e) => e.id)).toEqual(["old"]);
    expect(page2.page).toBe(2);
  });

  test("builds facets from all supplied events", () => {
    const facets = buildHistoryFacets([
      event({ id: "a", category: "access" }),
      event({ id: "b", category: "access", severity: "critical", outcome: "failure" }),
      event({ id: "c", category: "data", resource: { type: "invoices" }, actor: { id: "system", name: "System" } }),
    ]);
    expect(facets.total).toBe(3);
    expect(facets.categories.access).toBe(2);
    expect(facets.categories.data).toBe(1);
    expect(facets.severities.critical).toBe(1);
    expect(facets.outcomes.failure).toBe(1);
    expect(facets.sources[0]).toEqual({ value: "CRM", count: 3 });
    expect(facets.actors.find((a) => a.id === "system")?.count).toBe(1);
    expect(facets.resourceTypes.find((r) => r.value === "invoices")?.count).toBe(1);
    expect(toHistoryMs(new Date(T0))).toBe(T0);
  });
});

describe("InMemoryHistoryService and fixture", () => {
  test("loads filtered pages and notifies on append", async () => {
    const service = new InMemoryHistoryService({
      events: [
        input({ id: "one", timestamp: T0 - MIN }),
        input({ id: "two", timestamp: T0, category: "system", source: "Scheduler" }),
      ],
    });
    const gateway = service.gateway();
    let notified = 0;
    const unsubscribe = gateway.subscribe!(() => notified++);

    const page = await gateway.load({ category: "system" });
    expect(page.total).toBe(1);
    expect(page.events[0]!.id).toBe("two");
    expect(page.facets.total).toBe(2);

    const appended = service.append(
      input({ id: "three", timestamp: T0 + MIN, category: "access", action: "login" }),
    );
    expect(appended.timestamp).toBe(new Date(T0 + MIN).toISOString());
    expect(notified).toBe(1);
    const next = await gateway.load({});
    expect(next.total).toBe(3);
    expect(next.events[0]!.id).toBe("three");
    unsubscribe();
    service.append(input({ id: "four", timestamp: T0 + 2 * MIN }));
    expect(notified).toBe(1);
  });

  test("aborts pending load and exposes a realistic demo fixture", async () => {
    const slow = new InMemoryHistoryService({ latency: 50 });
    const controller = new AbortController();
    controller.abort();
    await expect(slow.gateway().load({}, controller.signal)).rejects.toMatchObject({ name: "AbortError" });

    const demo = createHistoryDemo({ now: T0, latency: 0 });
    const page = await demo.gateway.load({ pageSize: 100 });
    expect(page.facets.total).toBe(29);
    expect(page.facets.categories.access).toBeGreaterThan(0);
    expect(page.facets.categories.data).toBeGreaterThan(0);
    expect(page.facets.categories.action).toBeGreaterThan(0);
    expect(page.facets.categories.system).toBeGreaterThan(0);
    expect(page.facets.severities.critical).toBeGreaterThan(0);
    expect(page.facets.outcomes.denied).toBeGreaterThan(0);
    expect(page.facets.outcomes.failure).toBeGreaterThan(0);
    expect(page.events.some((ev) => ev.changes && ev.changes.length > 0)).toBe(true);
    expect(page.events.some((ev) => ev.resource?.type === "invoices")).toBe(true);
    expect(page.events.some((ev) => ev.actor?.type === "service")).toBe(true);
    expect(page.events[0]!.id).toBe("evt-1042");
  });
});
