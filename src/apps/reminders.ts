/**
 * Pure reminder helpers shared by Kanban and Scheduler.
 * Apps only model and edit reminder rules; delivery (cron, push, email…) is
 * the host's responsibility.
 */

export interface ReminderRule {
  minutesBefore: number;
}

export interface ReminderTrigger {
  /** Instant at which the reminder must fire. */
  at: Date;
  /** Minutes before the event/due instant. */
  minutesBefore: number;
  /** Index inside the original reminders array. */
  index: number;
}

export interface KanbanReminderOption {
  minutesBefore: number | null;
  labelKey: string;
  /** Default label in English when the host does not translate labelKey. */
  label: string;
}

export const KANBAN_REMINDER_OPTIONS: KanbanReminderOption[] = [
  { minutesBefore: null, labelKey: "ig.reminderNone", label: "Don't notify" },
  { minutesBefore: 0, labelKey: "ig.reminderAtDue", label: "When due" },
  { minutesBefore: 10, labelKey: "ig.reminder10m", label: "10 minutes before" },
  { minutesBefore: 30, labelKey: "ig.reminder30m", label: "30 minutes before" },
  { minutesBefore: 60, labelKey: "ig.reminder1h", label: "1 hour before" },
  { minutesBefore: 1440, labelKey: "ig.reminder1d", label: "1 day before" },
  { minutesBefore: 10080, labelKey: "ig.reminder1w", label: "1 week before" },
];

export const EVENT_REMINDER_OPTIONS: KanbanReminderOption[] = [
  { minutesBefore: null, labelKey: "ig.reminderNone", label: "Don't notify" },
  { minutesBefore: 10, labelKey: "ig.reminder10m", label: "10 minutes before" },
  { minutesBefore: 30, labelKey: "ig.reminder30m", label: "30 minutes before" },
  { minutesBefore: 60, labelKey: "ig.reminder1h", label: "1 hour before" },
  { minutesBefore: 1440, labelKey: "ig.reminder1d", label: "1 day before" },
];

/** Normalize unknown JSON into valid reminder rules (non-negative minutes). */
export function normalizeReminderRules(value: unknown): ReminderRule[] {
  if (!Array.isArray(value)) return [];
  const rules: ReminderRule[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const minutes = Number((item as { minutesBefore?: unknown }).minutesBefore);
    if (Number.isFinite(minutes) && minutes >= 0) {
      rules.push({ minutesBefore: Math.round(minutes) });
    }
  }
  return rules;
}

/** Compute the firing instants for an event start or due date. */
export function reminderTriggersAt(
  start: Date | string | number,
  reminders: unknown,
): ReminderTrigger[] {
  const startDate = start instanceof Date ? start : new Date(start);
  if (Number.isNaN(startDate.getTime())) return [];
  const triggers: ReminderTrigger[] = [];
  normalizeReminderRules(reminders).forEach((rule, index) => {
    triggers.push({
      at: new Date(startDate.getTime() - rule.minutesBefore * 60_000),
      minutesBefore: rule.minutesBefore,
      index,
    });
  });
  return triggers;
}

/** Convert a local wall-clock date/time in an IANA time zone to a UTC Date. */
export function zonedDateTimeToUtc(
  date: string,
  hour: number,
  minute: number,
  timeZone = "UTC",
): Date {
  const datePart = date.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return new Date(Number.NaN);
  let zone = timeZone || "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(new Date());
  } catch {
    zone = "UTC";
  }
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const offsetAt = (instant: number): number => {
    const parts = dtf.formatToParts(new Date(instant));
    const map: Record<string, string> = {};
    for (const part of parts) map[part.type] = part.value;
    const asUtc = Date.UTC(
      Number(map.year),
      Number(map.month) - 1,
      Number(map.day),
      Number(map.hour),
      Number(map.minute),
      Number(map.second),
    );
    return asUtc - instant;
  };
  let result = guess - offsetAt(guess);
  result = guess - offsetAt(result);
  return new Date(result);
}

export interface CardReminderInput {
  dueDate?: Date | string | number | null;
  reminders?: unknown;
}

/**
 * Reminder firing instants for a due-date-only Kanban card. Date-only cards
 * use `dueHour:dueMinute` in `timeZone` (defaults to 09:00 local time).
 */
export function cardReminderTriggers(
  card: CardReminderInput,
  options: { timeZone?: string; dueHour?: number; dueMinute?: number } = {},
): ReminderTrigger[] {
  if (card.dueDate == null || card.dueDate === "") return [];
  const { timeZone = "UTC", dueHour = 9, dueMinute = 0 } = options;
  const dateStr =
    card.dueDate instanceof Date
      ? card.dueDate.toISOString().slice(0, 10)
      : String(card.dueDate).slice(0, 10);
  const dueAt = zonedDateTimeToUtc(dateStr, dueHour, dueMinute, timeZone);
  if (Number.isNaN(dueAt.getTime())) return [];
  return reminderTriggersAt(dueAt, card.reminders);
}

/** True when the trigger falls inside the recent window and should fire now. */
export function isReminderDue(
  trigger: { at: Date },
  now: Date = new Date(),
  windowMs = 15 * 60_000,
): boolean {
  const ms = trigger.at.getTime();
  const nowMs = now.getTime();
  return ms <= nowMs && ms > nowMs - windowMs;
}
