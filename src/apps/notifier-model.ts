/**
 * Notifier — a simple cross-app notification bell.
 *
 * Sources own their notices and read state. They expose the current notices
 * via `list()`, call subscribers when that list changes and run quick actions
 * through `execute()`. Notifier only displays them, links to their target and
 * delegates actions back to the source that owns each notice.
 */

export type NotifierDate = string | number | Date;

export type NotifierPriority = "low" | "normal" | "high" | "critical";

export interface NotifierTarget {
  /** App that owns the destination. Filled from the source when omitted. */
  source?: string;
  /** Optional route or URL. The host decides how to open it. */
  path?: string;
  href?: string;
  /** Human label, e.g. "Mail" or "Chat". */
  label?: string;
  [key: string]: unknown;
}

export interface NotifierAction {
  id: string;
  label: string;
  /** Registered ignaui icon name. */
  icon?: string;
  primary?: boolean;
}

export interface NotifierNoticeInput {
  /** Stable id inside the source. */
  id: string;
  title: string;
  /** Short summary only. Never the full email or conversation. */
  body?: string;
  kind?: string;
  priority?: NotifierPriority;
  createdAt: NotifierDate;
  updatedAt?: NotifierDate;
  target?: NotifierTarget;
  actions?: NotifierAction[];
  /** Defaults to true. */
  unread?: boolean;
}

export interface NotifierNotice {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceIcon?: string;
  sourceColor?: string;
  title: string;
  body?: string;
  kind?: string;
  priority: NotifierPriority;
  createdAt: string;
  updatedAt: string;
  target?: NotifierTarget;
  actions: NotifierAction[];
  unread: boolean;
}

export interface NotifierSource {
  id: string;
  name: string;
  /** Registered ignaui icon name. */
  icon?: string;
  /** Accent color for the source chip (any CSS color). */
  color?: string;
  /** Current notices owned by the app. */
  list(): NotifierNoticeInput[];
  /** Calls the listener when `list()` may have changed. */
  subscribe?(listener: () => void): () => void;
  /** Runs a quick action. The source updates its own notices and notifies. */
  execute?(notice: NotifierNotice, action: NotifierAction): Promise<void> | void;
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

/** Unread first, then priority, then newest. */
export function sortNotifierNotices<T extends NotifierNotice>(notices: T[]): T[] {
  return [...notices].sort((a, b) => {
    const unread = Number(b.unread) - Number(a.unread);
    if (unread) return unread;
    const priority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (priority) return priority;
    return notifierMs(b.createdAt) - notifierMs(a.createdAt);
  });
}

export function notifierUnreadCount(notices: NotifierNotice[]): number {
  let count = 0;
  for (const notice of notices) {
    if (notice.unread) count++;
  }
  return count;
}
