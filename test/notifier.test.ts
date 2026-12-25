import { describe, expect, test } from "bun:test";
import {
  notifierMs,
  notifierUnreadCount,
  sortNotifierNotices,
} from "../src/apps/notifier-model.ts";
import type { NotifierNotice } from "../src/apps/notifier-model.ts";
import { createNotifierDemo } from "../src/apps/notifier-demo.ts";

const T0 = Date.parse("2026-12-23T10:00:00Z");

function notice(patch: Partial<NotifierNotice> = {}): NotifierNotice {
  return {
    id: "n1",
    sourceId: "chat",
    sourceName: "Chat",
    title: "Nuevo mensaje",
    priority: "normal",
    createdAt: new Date(T0).toISOString(),
    updatedAt: new Date(T0).toISOString(),
    actions: [],
    unread: true,
    ...patch,
  };
}

describe("notifier model helpers", () => {
  test("notifierMs accepts dates, numbers and ISO strings", () => {
    expect(notifierMs(new Date(T0))).toBe(T0);
    expect(notifierMs(T0)).toBe(T0);
    expect(notifierMs(new Date(T0).toISOString())).toBe(T0);
  });

  test("sorts unread first, then priority, then newest", () => {
    const notices = [
      notice({ id: "read-critical", unread: false, priority: "critical", createdAt: new Date(T0 + 4000).toISOString() }),
      notice({ id: "normal", priority: "normal", createdAt: new Date(T0 + 3000).toISOString() }),
      notice({ id: "critical-old", priority: "critical", createdAt: new Date(T0).toISOString() }),
      notice({ id: "critical-new", priority: "critical", createdAt: new Date(T0 + 2000).toISOString() }),
      notice({ id: "low", priority: "low", createdAt: new Date(T0 + 5000).toISOString() }),
    ];
    expect(sortNotifierNotices(notices).map((item) => item.id)).toEqual([
      "critical-new",
      "critical-old",
      "normal",
      "low",
      "read-critical",
    ]);
  });

  test("counts unread notices", () => {
    expect(notifierUnreadCount([])).toBe(0);
    expect(
      notifierUnreadCount([
        notice({ id: "a", unread: true }),
        notice({ id: "b", unread: false }),
        notice({ id: "c", unread: true }),
      ]),
    ).toBe(2);
  });
});

describe("notifier demo sources", () => {
  test("push and retract update the source and notify subscribers", () => {
    const demo = createNotifierDemo({ now: T0 });
    expect(demo.sources.flatMap((source) => source.list())).toHaveLength(5);

    let changes = 0;
    const off = demo.chat.subscribe?.(() => changes++);
    demo.chat.push({
      id: "live-1",
      title: "Nueva mención",
      createdAt: T0 + 1000,
      target: { path: "/chat/1", label: "Chat" },
    });
    expect(changes).toBe(1);
    expect(demo.chat.list()).toHaveLength(3);

    demo.chat.retract("live-1");
    expect(changes).toBe(2);
    expect(demo.chat.list()).toHaveLength(2);
    off?.();
  });

  test("quick actions remove the notice inside the source", async () => {
    const demo = createNotifierDemo({ now: T0 });
    const cw = demo.chatwoot.list().find((item) => item.id === "cw-42")!;
    const action = cw.actions!.find((item) => item.id === "claim-cw")!;
    let changes = 0;
    demo.chatwoot.subscribe?.(() => changes++);
    await demo.chatwoot.execute?.(
      {
        ...cw,
        sourceId: "chatwoot",
        sourceName: "Chatwoot",
        priority: cw.priority ?? "normal",
        createdAt: new Date(T0).toISOString(),
        updatedAt: new Date(T0).toISOString(),
        actions: cw.actions ?? [],
        unread: true,
      },
      action,
    );
    expect(demo.chatwoot.list().some((item) => item.id === "cw-42")).toBe(false);
    expect(changes).toBe(1);
  });
});
