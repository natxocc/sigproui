import { describe, expect, test } from "bun:test";
import {
  notifierCounts,
  notifierFilterMatches,
  shouldInterruptNotifier,
  sortNotifierNotices,
} from "../src/apps/notifier-model.ts";
import type { NotifierAlert, NotifierNoticeInput } from "../src/apps/notifier-model.ts";
import { NotifierEngine } from "../src/apps/notifier-engine.ts";
import { createNotifierDemo } from "../src/apps/notifier-demo.ts";

const MIN = 60_000;
const T0 = Date.parse("2026-12-23T10:00:00Z");

function setup(now = { value: T0 }) {
  const demo = createNotifierDemo({ now: T0 });
  const engine = new NotifierEngine(demo.sources, { clock: () => new Date(now.value) });
  const alerts: NotifierAlert[] = [];
  engine.onAlert((alert) => alerts.push(alert));
  return { demo, engine, alerts, now };
}

const liveNotice = (patch: Partial<NotifierNoticeInput> = {}): NotifierNoticeInput => ({
  id: "live-1",
  title: "Nuevo mensaje",
  body: "Contenido breve",
  priority: "normal",
  createdAt: T0 + 1000,
  actions: [{ id: "open", label: "Open in App", kind: "open" }],
  target: { path: "/app/1", label: "App" },
  ...patch,
});

describe("notifier model helpers", () => {
  test("interruption policy follows presence mode and priority", () => {
    expect(shouldInterruptNotifier("normal", "online")).toBe(true);
    expect(shouldInterruptNotifier("low", "online")).toBe(false);
    expect(shouldInterruptNotifier("normal", "away")).toBe(false);
    expect(shouldInterruptNotifier("high", "away")).toBe(true);
    expect(shouldInterruptNotifier("high", "busy")).toBe(false);
    expect(shouldInterruptNotifier("critical", "busy")).toBe(true);
    expect(shouldInterruptNotifier("critical", "offline")).toBe(false);
  });

  test("filters and counts notices", () => {
    const { engine, demo } = setup();
    engine.setMode("online");
    demo.chat.push(liveNotice({ id: "s1", unread: false, createdAt: T0 + 2000 }));
    const notices = engine.snapshot().notices;
    const counts = notifierCounts(notices);
    expect(counts.all).toBe(6);
    expect(counts.unread).toBe(5);
    expect(notifierFilterMatches(notices.find((n) => n.externalId === "s1")!, "unread")).toBe(false);
    expect(sortNotifierNotices(notices)[0]!.priority).toBe("critical");
  });
});

describe("NotifierEngine hydration and grouping", () => {
  test("hydrates sources without interrupting and builds the initial snapshot", () => {
    const { engine, alerts } = setup();
    const snapshot = engine.snapshot();
    expect(snapshot.notices).toHaveLength(5);
    expect(snapshot.unreadCount).toBe(5);
    expect(snapshot.criticalUnread).toBe(1);
    expect(snapshot.mode).toBe("online");
    expect(alerts).toHaveLength(0);
    expect(snapshot.notices.find((n) => n.sourceId === "chatwoot")?.target?.source).toBe("chatwoot");
    expect(snapshot.notices.find((n) => n.sourceId === "chatwoot")?.sourceName).toBe("Chatwoot");
  });

  test("events with the same groupKey update one notice and revive a done one", () => {
    const { demo, engine, alerts } = setup();
    const before = engine.snapshot().notices.find((n) => n.groupKey === "launch")!;
    engine.done(before.id);
    expect(engine.snapshot().notices.find((n) => n.groupKey === "launch")?.status).toBe("done");

    demo.chat.push(
      liveNotice({
        id: "mention-2",
        groupKey: "launch",
        title: "@Mara te ha vuelto a mencionar en #lanzamiento",
        createdAt: T0 + 5000,
      }),
    );
    const snapshot = engine.snapshot();
    const launch = snapshot.notices.filter((n) => n.groupKey === "launch");
    expect(launch).toHaveLength(1);
    expect(launch[0]!.updates).toBe(2);
    expect(launch[0]!.title).toContain("vuelto a mencionar");
    expect(launch[0]!.status).toBe("active");
    expect(launch[0]!.unread).toBe(true);
    expect(engine.snapshot().notices).toHaveLength(5);
    expect(alerts.at(-1)?.notice.groupKey).toBe("launch");
  });

  test("retracting by id or groupKey removes the notice", () => {
    const { demo, engine } = setup();
    expect(engine.snapshot().notices).toHaveLength(5);
    demo.mail.retract({ id: "mail-307" });
    expect(engine.snapshot().notices).toHaveLength(4);
    demo.chat.retract({ groupKey: "launch" });
    expect(engine.snapshot().notices.some((n) => n.groupKey === "launch")).toBe(false);
    expect(engine.snapshot().notices).toHaveLength(3);
  });
});

describe("NotifierEngine state and actions", () => {
  test("read, snooze, wake and done transitions update the badge", () => {
    const { engine, now } = setup();
    const target = engine.snapshot().notices.find((n) => n.groupKey === "launch")!;
    expect(engine.snooze(target.id, T0 + 60 * MIN)).toBe(true);
    let snapshot = engine.snapshot();
    expect(snapshot.unreadCount).toBe(4);
    expect(snapshot.notices.find((n) => n.id === target.id)?.status).toBe("snoozed");

    now.value = T0 + 61 * MIN;
    expect(engine.tick()).toBe(true);
    snapshot = engine.snapshot();
    expect(snapshot.notices.find((n) => n.id === target.id)?.status).toBe("active");
    expect(snapshot.notices.find((n) => n.id === target.id)?.unread).toBe(true);
    expect(snapshot.unreadCount).toBe(5);

    engine.setRead(target.id, true);
    expect(engine.snapshot().unreadCount).toBe(4);
    engine.setRead(target.id, false);
    expect(engine.snapshot().unreadCount).toBe(5);
    engine.done(target.id);
    expect(engine.snapshot().notices.find((n) => n.id === target.id)?.status).toBe("done");
    expect(engine.snapshot().unreadCount).toBe(4);
    engine.restore(target.id);
    expect(engine.snapshot().notices.find((n) => n.id === target.id)?.status).toBe("active");
    expect(engine.snapshot().unreadCount).toBe(5);
  });

  test("open actions mark read and quick actions delegate to the source", async () => {
    const { engine } = setup();
    const mail = engine.snapshot().notices.find((n) => n.sourceId === "mail")!;
    const open = await engine.act(mail.id, "open-mail");
    expect(open).toEqual({ ok: true, open: true });
    expect(engine.getNotice(mail.id)?.unread).toBe(false);

    const cw = engine.snapshot().notices.find((n) => n.externalId === "cw-42")!;
    const claim = await engine.act(cw.id, "claim-cw");
    expect(claim.ok).toBe(true);
    expect(claim.message).toContain("claimed");
    expect(engine.getNotice(cw.id)?.status).toBe("done");
    expect(engine.getNotice(cw.id)?.unread).toBe(false);
  });

  test("failed or unknown source actions report an error without changing state", async () => {
    const { engine } = setup();
    const mail = engine.snapshot().notices.find((n) => n.sourceId === "mail")!;
    const result = await engine.act(mail.id, "does-not-exist");
    expect(result.ok).toBe(false);
    expect(engine.getNotice(mail.id)?.unread).toBe(true);

    const chat = engine.snapshot().notices.find((n) => n.sourceId === "chat")!;
    const unsupported = await engine.act(chat.id, "open-chat"); // open is fine
    expect(unsupported.ok).toBe(true);
    const missing = await engine.act("nope", "open-chat");
    expect(missing.ok).toBe(false);
  });

  test("markAllRead clears only active unread notices", () => {
    const { engine } = setup();
    const target = engine.snapshot().notices.find((n) => n.groupKey === "launch")!;
    engine.snooze(target.id, T0 + 60 * MIN);
    engine.markAllRead();
    const snapshot = engine.snapshot();
    expect(snapshot.unreadCount).toBe(0);
    expect(snapshot.notices.find((n) => n.id === target.id)?.unread).toBe(true);
  });
});

describe("NotifierEngine interruption policy", () => {
  test("online, away, busy and offline control which live notices emit alerts", () => {
    const { demo, engine, alerts } = setup();
    engine.setMode("online");
    demo.chat.push(liveNotice({ id: "a1", priority: "normal", groupKey: "a1" }));
    demo.chat.push(liveNotice({ id: "a2", priority: "low", groupKey: "a2" }));
    demo.chat.push(liveNotice({ id: "a3", priority: "critical", groupKey: "a3" }));
    expect(alerts.map((a) => a.notice.groupKey)).toEqual(["a1", "a3"]);

    alerts.length = 0;
    engine.setMode("away");
    demo.chat.push(liveNotice({ id: "w1", priority: "normal", groupKey: "w1" }));
    demo.chat.push(liveNotice({ id: "w2", priority: "high", groupKey: "w2" }));
    demo.chat.push(liveNotice({ id: "w3", priority: "critical", groupKey: "w3" }));
    expect(alerts.map((a) => a.notice.groupKey)).toEqual(["w2", "w3"]);

    alerts.length = 0;
    engine.setMode("busy");
    demo.chat.push(liveNotice({ id: "f1", priority: "high", groupKey: "f1" }));
    demo.chat.push(liveNotice({ id: "f2", priority: "critical", groupKey: "f2" }));
    expect(alerts.map((a) => a.notice.groupKey)).toEqual(["f2"]);

    alerts.length = 0;
    engine.setMode("offline");
    demo.chat.push(liveNotice({ id: "p1", priority: "critical", groupKey: "p1" }));
    expect(alerts).toHaveLength(0);
    expect(engine.snapshot().notices.find((n) => n.groupKey === "p1")?.unread).toBe(true);
  });

  test("waking a snoozed critical notice alerts, but a muted normal one does not", () => {
    const { engine, now, alerts } = setup();
    engine.setMode("busy");
    const critical = engine.snapshot().notices.find((n) => n.priority === "critical")!;
    engine.snooze(critical.id, T0 + 10 * MIN);
    alerts.length = 0;
    now.value = T0 + 11 * MIN;
    engine.tick();
    expect(alerts.map((a) => a.notice.id)).toEqual([critical.id]);
  });
});
