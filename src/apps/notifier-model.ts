/**
 * Notifier — a single cross-app notification and action center.
 *
 * Apps emit notices (a summary, a deep-link target and the actions they allow).
 * The center groups them, keeps read/snooze/done state, chooses what may
 * interrupt and delegates every action back to the app that owns it. It never
 * copies an email or a chat conversation.
 */

export type NotifierDate = string | number | Date;

export type NotifierPriority = "low" | "normal" | "high" | "critical";

export type NotifierMode = "online" | "away" | "busy" | "offline";

export const NOTIFIER_MODES: readonly NotifierMode[] = ["online", "away", "busy", "offline"];

export type NotifierStatus = "active" | "snoozed" | "done";

export type NotifierFilter = "all" | "pending" | "unread" | "snoozed" | "done";

export interface NotifierTarget {
  /** App that owns the destination. Filled from the source when omitted. */
  source?: string;
  /** Optional route or URL. The host decides how to open it. */
  path?: string;
  href?: string;
  /** Human label, e.g. "Mail" or "Chatwoot". */
  label?: string;
  [key: string]: unknown;
}

export interface NotifierAction {
  id: string;
  label: string;
  /** `open` asks the host to navigate; `quick` runs through the source adapter. */
  kind: "open" | "quick";
  primary?: boolean;
}

export interface NotifierSuggestion {
  /** Id of one of the notice actions. */
  actionId: string;
  /** Why this is being suggested, shown next to the action. */
  reason: string;
}

export interface NotifierNoticeInput {
  /** Stable id inside the source. */
  id: string;
  /** Events sharing a groupKey update one notice instead of creating many. Defaults to id. */
  groupKey?: string;
  title: string;
  /** Short preview only. Never the full email or conversation. */
  body?: string;
  kind?: string;
  priority?: NotifierPriority;
  createdAt: NotifierDate;
  updatedAt?: NotifierDate;
  target?: NotifierTarget;
  actions?: NotifierAction[];
  suggestion?: NotifierSuggestion;
  /** Defaults to true. */
  unread?: boolean;
}

export interface NotifierNotice {
  /** Composite id used by the center: source + group. */
  id: string;
  /** Latest source-local id that updated this notice. */
  externalId: string;
  sourceId: string;
  sourceName: string;
  sourceIcon?: string;
  sourceColor?: string;
  groupKey: string;
  title: string;
  body?: string;
  kind?: string;
  priority: NotifierPriority;
  createdAt: string;
  updatedAt: string;
  target?: NotifierTarget;
  actions: NotifierAction[];
  suggestion?: NotifierSuggestion;
  status: NotifierStatus;
  unread: boolean;
  snoozedUntil: string | null;
  /** How many source events have updated this notice. Starts at 1. */
  updates: number;
}

export type NotifierSourceEvent =
  | { type: "upsert"; notice: NotifierNoticeInput }
  | { type: "retract"; id?: string; groupKey?: string };

export interface NotifierActionOutcome {
  /** Move the notice to Done (removed from pending and badge). */
  remove?: boolean;
  /** Mark read after the action. Defaults to true for a successful quick action. */
  read?: boolean;
  /** Optional feedback shown by the surface. */
  message?: string;
}

export interface NotifierSource {
  id: string;
  name: string;
  /** Registered ignaui icon name. */
  icon?: string;
  /** Accent color for the source chip (any CSS color). */
  color?: string;
  /** Initial notices, usually hydrated from a cache. */
  list(): NotifierNoticeInput[];
  /** Live updates from the source. */
  subscribe?(listener: (event: NotifierSourceEvent) => void): () => void;
  /**
   * Execute a `quick` action. `open` actions are handled by the host instead.
   * Adapters own validation and the real API call.
   */
  execute?(
    notice: NotifierNotice,
    action: NotifierAction,
  ): Promise<NotifierActionOutcome | void> | NotifierActionOutcome | void;
}

export interface NotifierSnapshot {
  mode: NotifierMode;
  notices: NotifierNotice[];
  /** Active, unread notices (snoozed and done excluded). */
  unreadCount: number;
  criticalUnread: number;
  generatedAt: string;
}

export interface NotifierAlert {
  notice: NotifierNotice;
}

export interface NotifierActionResult {
  ok: boolean;
  /** Present for `open` actions when the notice has a destination. */
  open?: boolean;
  message?: string;
  error?: string;
}

export interface NotifierShortcut {
  id: string;
  label: string;
  icon?: string;
  color?: string;
  href?: string;
  onSelect?: () => void;
}

/* --------------------------------- Helpers -------------------------------- */

export function notifierMs(value: NotifierDate): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  return Date.parse(value);
}

const PRIORITY_RANK: Record<NotifierPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export function notifierPriorityRank(priority: NotifierPriority): number {
  return PRIORITY_RANK[priority];
}

/** Whether a new notice may interrupt in the current mode. */
export function shouldInterruptNotifier(
  priority: NotifierPriority,
  mode: NotifierMode,
): boolean {
  switch (mode) {
    case "offline":
      return false;
    case "busy":
      return priority === "critical";
    case "away":
      return priority === "critical" || priority === "high";
    case "online":
      return priority !== "low";
  }
}

/** Active/unread first, then priority, then most recently updated. */
export function sortNotifierNotices<T extends NotifierNotice>(notices: T[]): T[] {
  return [...notices].sort((a, b) => {
    const aActive = a.status === "active" ? 0 : a.status === "snoozed" ? 1 : 2;
    const bActive = b.status === "active" ? 0 : b.status === "snoozed" ? 1 : 2;
    if (aActive !== bActive) return aActive - bActive;
    if (aActive < 2) {
      const unread = Number(b.unread) - Number(a.unread);
      if (unread) return unread;
    }
    const priority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (priority) return priority;
    return notifierMs(b.updatedAt) - notifierMs(a.updatedAt);
  });
}

export function notifierFilterMatches(notice: NotifierNotice, filter: NotifierFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "pending":
      return notice.status === "active";
    case "unread":
      return notice.unread && notice.status !== "done";
    case "snoozed":
      return notice.status === "snoozed";
    case "done":
      return notice.status === "done";
  }
}

export interface NotifierCounts {
  all: number;
  pending: number;
  unread: number;
  snoozed: number;
  done: number;
}

export function notifierCounts(notices: NotifierNotice[]): NotifierCounts {
  const counts: NotifierCounts = { all: 0, pending: 0, unread: 0, snoozed: 0, done: 0 };
  for (const notice of notices) {
    counts.all++;
    for (const filter of ["pending", "unread", "snoozed", "done"] as const) {
      if (notifierFilterMatches(notice, filter)) counts[filter]++;
    }
  }
  return counts;
}
