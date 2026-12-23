import {
  notifierMs,
  shouldInterruptNotifier,
  sortNotifierNotices,
} from "./notifier-model.ts";
import type {
  NotifierAction,
  NotifierActionResult,
  NotifierAlert,
  NotifierMode,
  NotifierNotice,
  NotifierNoticeInput,
  NotifierSnapshot,
  NotifierSource,
  NotifierSourceEvent,
  NotifierTarget,
} from "./notifier-model.ts";

export interface NotifierEngineOptions {
  clock?: () => Date;
  mode?: NotifierMode;
}

type AlertListener = (alert: NotifierAlert) => void;

const iso = (ms: number): string => new Date(ms).toISOString();

/**
 * In-memory notification hub. It is deliberately generic: sources produce
 * notices, the hub owns grouping/state/policy, and actions are delegated back.
 * A real service can replace this class behind the same UI by exposing the
 * same operations (snapshot, subscribe, act, setMode, tick, …).
 */
export class NotifierEngine {
  private readonly sources = new Map<string, NotifierSource>();
  private readonly notices = new Map<string, NotifierNotice>();
  /** sourceId:externalId -> internal group id */
  private readonly index = new Map<string, string>();
  private readonly listeners = new Set<() => void>();
  private readonly alertListeners = new Set<AlertListener>();
  private readonly unsubs: Array<() => void> = [];
  private clock: () => Date;
  private mode: NotifierMode;
  private disposed = false;

  constructor(sources: NotifierSource[], options: NotifierEngineOptions = {}) {
    this.clock = options.clock ?? (() => new Date());
    this.mode = options.mode ?? "available";
    const now = this.now();

    for (const source of sources) {
      if (this.sources.has(source.id)) continue;
      this.sources.set(source.id, source);
    }

    // Hydrate every source without creating interruption alerts.
    for (const source of this.sources.values()) {
      for (const input of source.list()) this.upsert(source, input, now, false);
    }
    // Subscribe only after hydration: subscribe() reports future changes.
    for (const source of this.sources.values()) {
      if (!source.subscribe) continue;
      this.unsubs.push(
        source.subscribe((event) => {
          if (!this.disposed) this.onSourceEvent(source, event);
        }),
      );
    }
  }

  private now(): number {
    return this.clock().getTime();
  }

  /* ------------------------------- Subscriptions --------------------------- */

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onAlert(listener: AlertListener): () => void {
    this.alertListeners.add(listener);
    return () => this.alertListeners.delete(listener);
  }

  private emit(): void {
    for (const listener of [...this.listeners]) {
      try {
        listener();
      } catch (error) {
        console.error(error);
      }
    }
  }

  private emitAlert(notice: NotifierNotice): void {
    for (const listener of [...this.alertListeners]) {
      try {
        listener({ notice });
      } catch (error) {
        console.error(error);
      }
    }
  }

  /* ------------------------------- Projection ------------------------------ */

  snapshot(): NotifierSnapshot {
    const notices = sortNotifierNotices([...this.notices.values()]);
    let unreadCount = 0;
    let criticalUnread = 0;
    for (const notice of notices) {
      if (notice.status !== "active" || !notice.unread) continue;
      unreadCount++;
      if (notice.priority === "critical") criticalUnread++;
    }
    return {
      mode: this.mode,
      notices,
      unreadCount,
      criticalUnread,
      generatedAt: iso(this.now()),
    };
  }

  getNotice(id: string): NotifierNotice | null {
    return this.notices.get(id) ?? null;
  }

  /* --------------------------------- Sources ------------------------------- */

  private onSourceEvent(source: NotifierSource, event: NotifierSourceEvent): void {
    if (event.type === "upsert") {
      this.upsert(source, event.notice, this.now(), true);
      return;
    }
    this.retract(source, event);
  }

  private upsert(
    source: NotifierSource,
    input: NotifierNoticeInput,
    now: number,
    live: boolean,
  ): void {
    const rawGroup = input.groupKey ?? input.id;
    const id = `${source.id}:${rawGroup}`;
    const externalKey = `${source.id}:${input.id}`;
    const existing = this.notices.get(id);
    const createdMs = existing
      ? notifierMs(existing.createdAt)
      : notifierMs(input.createdAt ?? now);
    const updatedMs =
      input.updatedAt != null
        ? notifierMs(input.updatedAt)
        : existing
          ? now
          : createdMs;

    const actions: NotifierAction[] = (input.actions ?? []).map((action) => ({ ...action }));
    const target: NotifierTarget | undefined = input.target
      ? { ...input.target, source: input.target.source ?? source.id }
      : undefined;
    const suggestion =
      input.suggestion && actions.some((a) => a.id === input.suggestion!.actionId)
        ? { ...input.suggestion }
        : undefined;

    const notice: NotifierNotice = {
      id,
      externalId: input.id,
      sourceId: source.id,
      sourceName: source.name,
      ...(source.icon ? { sourceIcon: source.icon } : {}),
      ...(source.color ? { sourceColor: source.color } : {}),
      groupKey: rawGroup,
      title: input.title,
      ...(input.body ? { body: input.body } : {}),
      ...(input.kind ? { kind: input.kind } : {}),
      priority: input.priority ?? "normal",
      createdAt: iso(createdMs),
      updatedAt: iso(updatedMs),
      ...(target ? { target } : {}),
      actions,
      ...(suggestion ? { suggestion } : {}),
      // A new event revives a done/snoozed conversation and becomes pending again.
      status: "active",
      unread: input.unread ?? true,
      snoozedUntil: null,
      updates: existing ? existing.updates + 1 : 1,
    };

    const previousGroup = this.index.get(externalKey);
    if (previousGroup && previousGroup !== id) {
      const previous = this.notices.get(previousGroup);
      if (previous && previous.externalId === input.id) this.notices.delete(previousGroup);
    }
    this.index.set(externalKey, id);
    this.notices.set(id, notice);
    this.emit();

    if (live && notice.unread && shouldInterruptNotifier(notice.priority, this.mode)) {
      this.emitAlert(notice);
    }
  }

  private retract(source: NotifierSource, event: Extract<NotifierSourceEvent, { type: "retract" }>): void {
    let key: string | undefined;
    if (event.groupKey) key = `${source.id}:${event.groupKey}`;
    else if (event.id) key = this.index.get(`${source.id}:${event.id}`) ?? `${source.id}:${event.id}`;
    if (!key) return;
    const existing = this.notices.get(key);
    if (!existing) return;
    this.notices.delete(key);
    for (const [external, group] of this.index) {
      if (group === key) this.index.delete(external);
    }
    this.emit();
  }

  /* ------------------------------ Engine actions --------------------------- */

  async act(noticeId: string, actionId: string): Promise<NotifierActionResult> {
    const notice = this.notices.get(noticeId);
    if (!notice) return { ok: false, error: "This notification is no longer available." };
    const action = notice.actions.find((candidate) => candidate.id === actionId);
    if (!action) return { ok: false, error: "This action is no longer available." };

    if (action.kind === "open") {
      this.markRead(noticeId, true);
      if (!notice.target) return { ok: true, open: false };
      return { ok: true, open: true };
    }

    const source = this.sources.get(notice.sourceId);
    if (!source?.execute) {
      return { ok: false, error: "This app cannot run that action from here." };
    }
    try {
      const outcome = await source.execute(
        {
          ...notice,
          actions: notice.actions.map((a) => ({ ...a })),
          ...(notice.target ? { target: { ...notice.target } } : {}),
        },
        { ...action },
      );
      if (outcome?.remove) {
        this.markDone(noticeId);
      } else if (outcome?.read !== false) {
        this.markRead(noticeId, true);
      }
      return { ok: true, ...(outcome?.message ? { message: outcome.message } : {}) };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "The app could not complete this action.",
      };
    }
  }

  private patch(id: string, fn: (notice: NotifierNotice) => NotifierNotice): boolean {
    const current = this.notices.get(id);
    if (!current) return false;
    const next = fn(current);
    if (next === current) return false;
    this.notices.set(id, next);
    this.emit();
    return true;
  }

  private markDone(id: string): void {
    this.patch(id, (notice) =>
      notice.status === "done" && !notice.unread && notice.snoozedUntil === null
        ? notice
        : { ...notice, status: "done", unread: false, snoozedUntil: null },
    );
  }

  private markRead(id: string, read: boolean): void {
    this.patch(id, (notice) => {
      const unread = !read;
      if (notice.unread === unread) return notice;
      return { ...notice, unread };
    });
  }

  setRead(id: string, read = true): void {
    this.markRead(id, read);
  }

  snooze(id: string, until: number): boolean {
    const current = this.notices.get(id);
    if (!current || current.status === "done") return false;
    if (!Number.isFinite(until) || until <= this.now()) return false;
    let changed = false;
    this.patch(id, (notice) => {
      if (notice.status === "done") return notice;
      changed = true;
      return { ...notice, status: "snoozed", snoozedUntil: iso(until) };
    });
    return changed;
  }

  done(id: string): boolean {
    const current = this.notices.get(id);
    if (!current) return false;
    this.markDone(id);
    return true;
  }

  restore(id: string): boolean {
    const current = this.notices.get(id);
    if (!current || current.status !== "done") return false;
    this.patch(id, (notice) => ({
      ...notice,
      status: "active",
      unread: true,
      snoozedUntil: null,
    }));
    return true;
  }

  wake(id: string): boolean {
    const current = this.notices.get(id);
    if (!current || current.status !== "snoozed") return false;
    this.patch(id, (notice) => ({
      ...notice,
      status: "active",
      unread: true,
      snoozedUntil: null,
    }));
    return true;
  }

  markAllRead(): void {
    let changed = false;
    for (const [id, notice] of this.notices) {
      if (notice.status === "active" && notice.unread) {
        this.notices.set(id, { ...notice, unread: false });
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  setMode(mode: NotifierMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.emit();
  }

  /** Wake due snoozes. Call periodically (the UI does) or in tests with a fake clock. */
  tick(): boolean {
    const now = this.now();
    let changed = false;
    const woken: NotifierNotice[] = [];
    for (const [id, notice] of this.notices) {
      if (notice.status !== "snoozed" || !notice.snoozedUntil) continue;
      if (notifierMs(notice.snoozedUntil) > now) continue;
      const next: NotifierNotice = {
        ...notice,
        status: "active",
        unread: true,
        snoozedUntil: null,
        updatedAt: iso(now),
      };
      this.notices.set(id, next);
      woken.push(next);
      changed = true;
    }
    if (!changed) return false;
    this.emit();
    for (const notice of woken) {
      if (notice.unread && shouldInterruptNotifier(notice.priority, this.mode)) {
        this.emitAlert(notice);
      }
    }
    return true;
  }

  dispose(): void {
    this.disposed = true;
    for (const unsubscribe of this.unsubs.splice(0)) {
      try {
        unsubscribe();
      } catch {
        /* ignore third-party cleanup errors */
      }
    }
    this.listeners.clear();
    this.alertListeners.clear();
  }
}
