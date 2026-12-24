import { effect, h, signal } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";
import { formatWith } from "../lang/format.ts";
import { addDays, addMonths, addYears, endOfDay, sameDay, startOfDay, startOfWeek } from "../core/dates.ts";
import { clamp } from "../core/math.ts";
import { Button } from "../components/button.ts";
import { Dialog } from "../components/dialog.ts";
import { ConfirmDialog } from "../components/confirm-dialog.ts";
import { Winbox } from "../components/winbox.ts";
import { Input, Textarea } from "../components/input.ts";
import { DatePickerRange } from "../components/date-picker.ts";
import { ColorPicker } from "../components/color-picker.ts";
import { Checkbox } from "../components/checkbox.ts";
import { Select } from "../components/select.ts";
import { Popover } from "../components/popover.ts";
import { Tag } from "../components/tag.ts";
import { Icon } from "../components/icon.ts";
import { Toolbar } from "../components/toolbar.ts";
import { ToggleGroup } from "../components/toggle-group.ts";


export type SchedulerView = "month" | "week" | "day" | "year" | "agenda";

export interface CalendarEventTag {
  label: string;
  variant?: "default" | "secondary" | "info" | "success" | "warning" | "error" | "outline";
  /** Custom CSS color. Tags with a color paint the event side accent (border-left). */
  color?: string;
}

export type CalendarEventStatus = "confirmed" | "tentative" | "cancelled";
export type CalendarEventFreeBusy = "free" | "busy";
export type CalendarEventPrivacy = "public" | "private" | "secret";
export type CalendarEventPartstat = "needs-action" | "accepted" | "declined" | "tentative";
export type CalendarEventRecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

/** Reminder before an event (maps to JSCalendar `alerts`). */
export interface EventReminder {
  minutesBefore: number;
}

/** Event attendee (maps to JSCalendar `participants`). */
export interface EventAttendee {
  email: string;
  name?: string;
  partstat?: CalendarEventPartstat;
}

/** Simple recurrence rule (maps to JSCalendar `recurrenceRules` / `RRULE`). */
export interface EventRecurrence {
  frequency: CalendarEventRecurrenceFrequency;
  interval?: number;
  count?: number;
  until?: Date | string;
  byWeekday?: number[];
}

export interface CalendarEvent {
  id: string;
  title: Child;
  description?: Child;
  start: Date | string;
  end?: Date | string;
  allDay?: boolean;
  color?: string;
  tags?: CalendarEventTag[];
  data?: unknown;
  /** Calendar the event belongs to (`CalendarInfo.id`). */
  calendarId?: string;
  /** Per-event read-only flag (adapter-level permissions). */
  readonly?: boolean;
  /** IANA time zone, e.g. "Europe/Madrid". */
  timeZone?: string;
  /** Location (JSCalendar `locations`, CalDAV `LOCATION`). */
  location?: string;
  status?: CalendarEventStatus;
  freeBusy?: CalendarEventFreeBusy;
  privacy?: CalendarEventPrivacy;
  reminders?: EventReminder[];
  attendees?: EventAttendee[];
  recurrence?: EventRecurrence;
  /** Instance identifier when an occurrence is expanded from a series. */
  recurrenceId?: string;
}

export interface CalendarInfo {
  id: string;
  name: string;
  color?: string;
  readOnly?: boolean;
  timeZone?: string;
}

/** Visible window of the scheduler. `start` is inclusive, `end` exclusive. */
export interface SchedulerRange {
  start: Date;
  end: Date;
  view: SchedulerView;
}

export type SchedulerEventField =
  | "description"
  | "calendar"
  | "color"
  | "tags"
  // Reserved for phases 2 and 3 (accepted in `fields`, no editor UI yet).
  | "timeZone"
  | "location"
  | "status"
  | "freeBusy"
  | "privacy"
  | "reminders"
  | "attendees"
  | "recurrence";

export interface SchedulerProps {
  view?: PropValue<SchedulerView>;
  onViewChange?: (view: SchedulerView) => void;
  date?: PropValue<Date>;
  onDateChange?: (date: Date) => void;
  events?: PropValue<CalendarEvent[]>;
  /** Calendars available to the user (name, color, permissions). */
  calendars?: PropValue<CalendarInfo[]>;
  /** Called when a calendar is renamed or recolored (editable, non-read-only calendars). */
  onCalendarUpdate?: (calendar: CalendarInfo) => void;
  /** Default calendar for new events. */
  calendarId?: PropValue<string>;
  onCalendarChange?: (id: string) => void;
  /** Tag catalog (label + color) offered in the event editor. Defaults to built-in presets. */
  tags?: PropValue<CalendarEventTag[]>;
  /** Called when the tag catalog changes (manage-tags dialog). */
  onTagsChange?: (tags: CalendarEventTag[]) => void;
  /** Ids of calendars currently visible. `undefined` = all visible. */
  visibleCalendars?: PropValue<string[] | undefined>;
  /** Called when the visible-calendar filter changes. */
  onVisibleCalendarsChange?: (ids: string[] | undefined) => void;
  /** Fallback IANA time zone for new events. */
  timeZone?: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  locale?: string;
  /** Hour range for week/day view. */
  startHour?: number;
  endHour?: number;
  /** Number of days to show in agenda view. */
  agendaDays?: number;
  /** Snap step for drag/resize/create, in minutes. */
  snapMinutes?: number;
  /** Duration of an event created by a single click, in minutes. */
  defaultDuration?: number;
  /** Fields shown in the event editor (all phase-1 fields by default). */
  fields?: SchedulerEventField[];
  /** Enables editing UI (create/move/resize/edit/delete). */
  editable?: PropValue<boolean>;
  /** Called with the visible window whenever the view or date changes. */
  onRangeChange?: (range: SchedulerRange) => void;
  onEventClick?: (event: CalendarEvent) => void;
  onSlotClick?: (start: Date, end: Date) => void;
  /** Called when an event is created or edited. */
  onEventSave?: (event: CalendarEvent) => void;
  /** Called when an event is deleted. */
  onEventDelete?: (event: CalendarEvent) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

type NormEvent = CalendarEvent & { _start: Date; _end: Date; _title: string; _description: string };

const asDate = (v: Date | string): Date => (v instanceof Date ? new Date(v) : new Date(v));
const snap = (mins: number, step: number): number => Math.round(mins / step) * step;
const toTitle = (v: Child): string => typeof v === "string" || typeof v === "number" ? String(v) : "";

/** Built-in tag catalog used when no `tags` prop is provided. */
const DEFAULT_TAG_DEFS: CalendarEventTag[] = [
  { label: "Meeting", color: "#ef4444" },
  { label: "Personal", color: "#22c55e" },
  { label: "Work", color: "#3b82f6" },
  { label: "Important", color: "#f59e0b" },
];

const monthLabel = (d: Date, loc?: string): string => formatWith(d, { month: "long", year: "numeric" }, loc);
const monthShort = (d: Date, loc?: string): string => formatWith(d, { month: "long" }, loc);
const dayLabel = (d: Date, loc?: string): string => formatWith(d, { weekday: "short" }, loc);
const dayNum = (d: Date, loc?: string): string => formatWith(d, { day: "numeric" }, loc);
const fullDateLabel = (d: Date, loc?: string): string => formatWith(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, loc);
const timeLabel = (hr: number): string => `${String(hr).padStart(2, "0")}:00`;
const fmtTime = (d: Date, loc?: string): string => formatWith(d, { hour: "2-digit", minute: "2-digit" }, loc);
const fmtDateTime = (d: Date, loc?: string): string => formatWith(d, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }, loc);

const normalizeEvents = (events: CalendarEvent[]): NormEvent[] =>
  events.map((ev) => {
    const _start = asDate(ev.start);
    const _end = ev.end ? asDate(ev.end) : (ev.allDay ? endOfDay(_start) : new Date(_start.getTime() + 60 * 60 * 1000));
    return { ...ev, _start, _end: _end >= _start ? _end : _start, _title: toTitle(ev.title), _description: toTitle(ev.description) };
  });

/** Strips internal `_start/_end/_title/_description` fields, keeping only CalendarEvent props. */
const cleanEvent = (ev: CalendarEvent): CalendarEvent => {
  const out: CalendarEvent = { id: ev.id, title: ev.title, start: ev.start };
  if (ev.description !== undefined) out.description = ev.description;
  if (ev.end !== undefined) out.end = ev.end;
  if (ev.allDay !== undefined) out.allDay = ev.allDay;
  if (ev.color !== undefined) out.color = ev.color;
  if (ev.tags !== undefined) out.tags = ev.tags;
  if (ev.data !== undefined) out.data = ev.data;
  if (ev.calendarId !== undefined) out.calendarId = ev.calendarId;
  if (ev.readonly !== undefined) out.readonly = ev.readonly;
  if (ev.timeZone !== undefined) out.timeZone = ev.timeZone;
  if (ev.location !== undefined) out.location = ev.location;
  if (ev.status !== undefined) out.status = ev.status;
  if (ev.freeBusy !== undefined) out.freeBusy = ev.freeBusy;
  if (ev.privacy !== undefined) out.privacy = ev.privacy;
  if (ev.reminders !== undefined) out.reminders = ev.reminders;
  if (ev.attendees !== undefined) out.attendees = ev.attendees;
  if (ev.recurrence !== undefined) out.recurrence = ev.recurrence;
  if (ev.recurrenceId !== undefined) out.recurrenceId = ev.recurrenceId;
  return out;
};

const overlapsDay = (ev: NormEvent, day: Date): boolean => {
  const s = startOfDay(day).getTime();
  const e = endOfDay(day).getTime();
  return ev._start.getTime() <= e && ev._end.getTime() >= s;
};

function getMonthCells(date: Date, weekStartsOn: number): Date[] {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = startOfWeek(first, weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}
function getWeekDays(date: Date, weekStartsOn: number): Date[] {
  const start = startOfWeek(date, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
function withHM(day: Date, totalMinutes: number): Date {
  const m = clamp(totalMinutes, 0, 24 * 60);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60, 0, 0);
}

/**
 * Scheduler — calendar for agendas and events (month/week/day/year/agenda).
 */
export function Scheduler(props: SchedulerProps = {}): Element {
  const {
    view,
    onViewChange,
    date,
    onDateChange,
    events,
    calendars,
    onCalendarUpdate,
    calendarId,
    onCalendarChange,
    tags: tagDefsProp,
    onTagsChange,
    visibleCalendars,
    onVisibleCalendarsChange,
    timeZone,
    weekStartsOn = 1,
    locale,
    startHour = 7,
    endHour = 20,
    agendaDays = 30,
    snapMinutes = 30,
    defaultDuration = 60,
    fields,
    editable,
    onRangeChange,
    onEventClick,
    onSlotClick,
    onEventSave,
    onEventDelete,
    class: cls,
    ...rest
  } = props;

  const viewState = useStateValue<SchedulerView>(view, "month", onViewChange);
  const dateState = useStateValue<Date>(date, startOfDay(new Date()), onDateChange);
  const editMode = useStateValue<boolean>(editable, true);
  const calendarState = useStateValue<string | undefined>(
    calendarId,
    undefined,
    onCalendarChange ? (id) => { if (id !== undefined) onCalendarChange(id); } : undefined,
  );
  const tagDefsState = useStateValue<CalendarEventTag[]>(tagDefsProp, DEFAULT_TAG_DEFS, onTagsChange);
  const visibleCalState = useStateValue<string[] | undefined>(visibleCalendars, undefined, onVisibleCalendarsChange);

  // dialogs / editor state
  const selected = signal<NormEvent | null>(null);
  const detailOpen = signal(false);
  const editorOpen = signal(false);
  const editing = signal<CalendarEvent | null>(null);
  const draftTitle = signal("");
  const draftDescription = signal("");
  const draftAllDay = signal(false);
  const draftRange = signal<{ from: Date | null; to: Date | null }>({ from: null, to: null });
  const draftTags = signal<string[]>([]);
  const draftCalendarId = signal<string | undefined>(undefined);
  const draftReminder = signal<number | null>(null);
  const draftTimeZone = signal<string | undefined>(undefined);
  const toolsOpen = signal(false);
  const tagsDialogOpen = signal(false);
  const calendarsDialogOpen = signal(false);
  /** Local (client-side) overrides for calendar name/color, keyed by calendar id. */
  const calOverrides = signal<Record<string, { name?: string; color?: string }>>({});
  const confirmMove = signal<{ ev: NormEvent; start: Date; end: Date } | null>(null);
  const confirmDelete = signal<CalendarEvent | null>(null);
  let suppressClickUntil = 0;
  const dragGhost = signal<{ evId: string; dayKey: string; startMin: number; endMin: number } | null>(null);
  const rangeSel = signal<{ dayKey: string; startMin: number; endMin: number } | null>(null);
  const monthRange = signal<{ start: string; end: string } | null>(null);
  const monthDrag = signal<{ evId: string; dayKey: string } | null>(null);

  const getEvents = (): NormEvent[] => {
    const vis = visibleCalState.read();
    const raw = readProp(events, []);
    const filtered = vis ? raw.filter((ev) => !ev.calendarId || vis.includes(ev.calendarId)) : raw;
    return normalizeEvents(filtered);
  };
  const getCalendars = (): CalendarInfo[] => {
    const ov = calOverrides();
    return readProp(calendars, []).map((c) => (ov[c.id] ? { ...c, ...ov[c.id] } : c));
  };
  const findCalendar = (id?: string): CalendarInfo | undefined =>
    id ? getCalendars().find((c) => c.id === id) : undefined;
  /** Color dot shown before the calendar name in Select options. */
  const calIcon = (c: CalendarInfo): Child | undefined =>
    c.color ? h("span", { class: "ig-scheduler-manage-swatch", style: `background:${c.color};` }) : undefined;
  const defaultCalendar = (): CalendarInfo | undefined => {
    const list = getCalendars();
    return findCalendar(calendarState.read()) ?? list[0];
  };
  const current = (): Date => dateState.read();
  const v = (): SchedulerView => viewState.read();
  const canEdit = (): boolean => !!editMode.read();
  const isEventReadOnly = (ev: CalendarEvent): boolean => {
    if (ev.readonly) return true;
    const cal = findCalendar(ev.calendarId);
    return !!cal?.readOnly;
  };
  const canEditEvent = (ev: CalendarEvent): boolean => canEdit() && !isEventReadOnly(ev);
  const canCreate = (): boolean => {
    if (!canEdit()) return false;
    const cal = defaultCalendar();
    return !cal?.readOnly;
  };
  /** Color of the first tag with a color, used as the event side accent. */
  const tagAccent = (ev: { tags?: CalendarEventTag[] }): string | undefined =>
    ev.tags?.find((tg) => tg.color)?.color;
  const showField = (field: SchedulerEventField): boolean =>
    (fields ?? ["description", "calendar", "color", "tags", "reminders"]).includes(field);
  const step = (): number => Math.max(1, snapMinutes);

  const visibleRange = (d: Date, viewName: SchedulerView): SchedulerRange => {
    if (viewName === "week") {
      const start = startOfWeek(d, weekStartsOn);
      return { start, end: addDays(start, 7), view: viewName };
    }
    if (viewName === "day") {
      const start = startOfDay(d);
      return { start, end: addDays(start, 1), view: viewName };
    }
    if (viewName === "year") {
      const y = d.getFullYear();
      return { start: new Date(y, 0, 1), end: new Date(y + 1, 0, 1), view: viewName };
    }
    if (viewName === "agenda") {
      const start = startOfDay(d);
      return { start, end: addDays(start, Math.max(1, agendaDays)), view: viewName };
    }
    const cells = getMonthCells(d, weekStartsOn);
    return { start: cells[0]!, end: addDays(cells[41]!, 1), view: viewName };
  };

  effect(() => {
    if (!onRangeChange) return;
    const d = current();
    const viewName = v();
    onRangeChange(visibleRange(d, viewName));
  });

  const goToday = () => dateState.write(startOfDay(new Date()));
  const goPrev = () => { const d = current(); const n = v(); dateState.write(n === "month" ? addMonths(d, -1) : n === "week" ? addDays(d, -7) : n === "day" ? addDays(d, -1) : n === "year" ? addYears(d, -1) : addDays(d, -Math.max(1, agendaDays))); };
  const goNext = () => { const d = current(); const n = v(); dateState.write(n === "month" ? addMonths(d, 1) : n === "week" ? addDays(d, 7) : n === "day" ? addDays(d, 1) : n === "year" ? addYears(d, 1) : addDays(d, Math.max(1, agendaDays))); };

  const headerTitle = (): string => {
    const d = current();
    const viewName = v();
    if (viewName === "day") return fullDateLabel(d, locale);
    if (viewName === "year") return String(d.getFullYear());
    if (viewName === "week") {
      const days = getWeekDays(d, weekStartsOn); const a = days[0]!; const b = days[6]!;
      const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
      const fmt = (x: Date, opts: Intl.DateTimeFormatOptions) => formatWith(x, opts, locale);
      return sameMonth ? `${fmt(a, { day: "numeric" })} – ${fmt(b, { day: "numeric", month: "long", year: "numeric" })}` : `${fmt(a, { day: "numeric", month: "short" })} – ${fmt(b, { day: "numeric", month: "short", year: "numeric" })}`;
    }
    if (viewName === "agenda") {
      const end = addDays(d, Math.max(1, agendaDays) - 1);
      const fmt = (x: Date) => formatWith(x, { day: "numeric", month: "short", year: "numeric" }, locale);
      return `${fmt(d)} – ${fmt(end)}`;
    }
    return monthLabel(d, locale);
  };

  const openEditor = (base: Partial<CalendarEvent> & { start: Date; end: Date; fromMonth?: boolean }) => {
    editing(base.id ? cleanEvent(base as CalendarEvent) : null);
    const cal = findCalendar(base.calendarId ?? calendarState.read()) ?? defaultCalendar();
    draftTitle(toTitle(base.title) || "");
    draftDescription(toTitle(base.description) || "");
    draftCalendarId(base.calendarId ?? cal?.id);
    draftTimeZone(base.timeZone ?? timeZone ?? cal?.timeZone);
    draftAllDay(base.allDay ?? !!base.fromMonth);
    draftRange({ from: new Date(base.start), to: new Date(base.end) });
    draftTags((base.tags || []).map((tg) => tg.label));
    draftReminder(base.reminders?.[0]?.minutesBefore ?? null);
    detailOpen(false);
    editorOpen(true);
  };

  const closeEditor = () => { editorOpen(false); rangeSel(null); monthRange(null); };

  const saveEditor = () => {
    const r = draftRange();
    if (!r.from) return;
    const title = draftTitle().trim();
    if (!title) return;
    const from = r.from;
    const to = r.to || (draftAllDay() ? endOfDay(from) : new Date(from.getTime() + defaultDuration * 60 * 1000));
    const prev = editing();
    const defs = tagDefsState.read();
    const tags: CalendarEventTag[] = draftTags().map((label) => {
      const def = defs.find((d) => d.label === label);
      return { label, color: def?.color, variant: "secondary" as const };
    });
    const ev: CalendarEvent = {
      ...(prev ?? {}),
      id: prev?.id || `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title,
      description: draftDescription().trim() || undefined,
      start: draftAllDay() ? startOfDay(from) : from,
      end: draftAllDay() ? endOfDay(startOfDay(to)) : to,
      allDay: draftAllDay(),
      tags,
      calendarId: draftCalendarId(),
      timeZone: draftTimeZone(),
      ...(showField("reminders")
        ? { reminders: draftReminder() == null ? [] : [{ minutesBefore: draftReminder()! }] }
        : {}),
      data: prev?.data,
    };
    closeEditor();
    onEventSave?.(ev);
  };

  const askMove = (ev: NormEvent, newStart: Date) => {
    const duration = Math.max(step() * 60 * 1000, ev._end.getTime() - ev._start.getTime());
    const newEnd = ev.allDay ? endOfDay(newStart) : new Date(newStart.getTime() + duration);
    confirmMove({ ev, start: newStart, end: newEnd });
  };

  const applyMove = () => {
    const m = confirmMove();
    if (!m) return;
    confirmMove(null);
    onEventSave?.({ ...cleanEvent(m.ev), start: m.start, end: m.end });
  };

  const moveEventToDay = (ev: NormEvent, day: Date) => {
    const s = new Date(day.getFullYear(), day.getMonth(), day.getDate(), ev._start.getHours(), ev._start.getMinutes(), 0, 0);
    askMove(ev, ev.allDay ? startOfDay(day) : s);
  };

  const dayKeyAt = (x: number, y: number): string | null =>
    (document.elementFromPoint(x, y) as HTMLElement | null)
      ?.closest?.("[data-day]")
      ?.getAttribute("data-day") ?? null;

  /** Month-view drag: moving an event chip/bar across day cells asks to reschedule it. */
  const startMonthDrag = (ev: NormEvent, e: PointerEvent): void => {
    if (!canEditEvent(ev) || e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;
    const onMove = (me: PointerEvent) => {
      if (!moved && Math.hypot(me.clientX - startX, me.clientY - startY) < 4) return;
      moved = true;
      const iso = dayKeyAt(me.clientX, me.clientY);
      if (iso) monthDrag({ evId: ev.id, dayKey: iso });
    };
    const onUp = (me: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const g = monthDrag();
      monthDrag(null);
      if (!moved || !g) return;
      suppressClickUntil = Date.now() + 400;
      const iso = dayKeyAt(me.clientX, me.clientY);
      if (iso) moveEventToDay(ev, new Date(iso));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /** CSS vars for an event block: background comes from the calendar, side accent from the first colored tag. */
  const eventVars = (ev: { tags?: CalendarEventTag[]; calendarId?: string }): string => {
    const calBg = findCalendar(ev.calendarId)?.color;
    const accent = tagAccent(ev);
    return [calBg ? `--ig-cal-bg:${calBg};` : "", accent ? `--ig-tag-accent:${accent};` : ""].join("");
  };
  const tagsRow = (ev: { tags?: CalendarEventTag[] }): Element | null =>
    ev.tags && ev.tags.length ? h("div", { class: "ig-scheduler-tags" }, ev.tags.map((tg) => Tag({ variant: tg.variant || "secondary", color: tg.color }, tg.label))) : null;

  const openEventDetail = (ev: NormEvent) => {
    selected(ev);
    detailOpen(true);
    onEventClick?.(ev);
  };

  const eventChip = (ev: NormEvent, compact = false): Element =>
    h("button", {
      type: "button",
      class: cn("ig-scheduler-event", compact && "is-compact", ev.allDay && "is-allday"),
      style: eventVars(ev),
      onclick: (e: Event) => { e.stopPropagation(); if (Date.now() < suppressClickUntil || confirmMove()) return; openEventDetail(ev); },
      onpointerdown: (e: PointerEvent) => startMonthDrag(ev, e),
      title: ev._title || undefined,
    }, [
      !ev.allDay && !compact ? h("span", { class: "ig-scheduler-event-time" }, fmtTime(ev._start, locale)) : null,
      h("span", { class: "ig-scheduler-event-title" }, ev.title),
    ].filter(Boolean) as Child[]);

  const renderMonth = (): Element => {
    const days = getWeekDays(current(), weekStartsOn);
    return h("div", { class: "ig-scheduler-month" }, [
      h("div", { class: "ig-scheduler-month-head" }, days.map((d) => h("div", { class: "ig-scheduler-weekday" }, dayLabel(d, locale)))),
      h("div", { class: "ig-scheduler-month-weeks" }, () => {
        const d = current();
        const cells = getMonthCells(d, weekStartsOn);
        const all = getEvents();
        const today = startOfDay(new Date());
        const mdrag = monthDrag();
        const mrange = monthRange();
        const weeks: Date[][] = [];
        for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

        const isMultiDay = (ev: NormEvent) => startOfDay(ev._start).getTime() !== startOfDay(ev._end).getTime();

        return weeks.map((week) => {
          const weekStart = startOfDay(week[0]!);
          const weekEnd = startOfDay(week[6]!);

          // spanning events for this week
          const spans = all.filter((ev) => isMultiDay(ev) && startOfDay(ev._start) <= weekEnd && startOfDay(ev._end) >= weekStart && !(mdrag && mdrag.evId === ev.id));
          // assign lanes
          const lanes: NormEvent[][] = [];
          const laneOf = new Map<string, number>();
          spans.sort((a,b) => a._start.getTime() - b._start.getTime() || (b._end.getTime()-b._start.getTime()) - (a._end.getTime()-a._start.getTime()));
          for (const ev of spans) {
            const evStart = Math.max(0, Math.round((startOfDay(ev._start).getTime() - weekStart.getTime()) / 86400000));
            const evEnd = Math.min(6, Math.round((startOfDay(ev._end).getTime() - weekStart.getTime()) / 86400000));
            let lane = 0;
            while (true) {
              const used = (lanes[lane] || []).some((other) => {
                const oS = Math.max(0, Math.round((startOfDay(other._start).getTime() - weekStart.getTime()) / 86400000));
                const oE = Math.min(6, Math.round((startOfDay(other._end).getTime() - weekStart.getTime()) / 86400000));
                return !(evEnd < oS || evStart > oE);
              });
              if (!used) break;
              lane++;
            }
            (lanes[lane] ||= []).push(ev);
            laneOf.set(ev.id, lane);
          }
          const laneCount = Math.min(lanes.length, 3);

          const dayCells = week.map((day) => {
            const dayKey = startOfDay(day).toISOString();
            const inMonth = day.getMonth() === d.getMonth();
            const dayEvents = all.filter((ev) => !isMultiDay(ev) && overlapsDay(ev, day) && !(mdrag && mdrag.evId === ev.id));
            const visible = dayEvents.slice(0, Math.max(0, 3 - laneCount));
            const more = dayEvents.length - visible.length;
            const inRange = !!(mrange && dayKey >= mrange.start && dayKey <= mrange.end);
            const isDropTarget = !!(mdrag && mdrag.dayKey === dayKey);
            const ghostEv = mdrag && mdrag.dayKey === dayKey ? all.find((ev) => ev.id === mdrag.evId) : null;
            return h("div", {
              class: cn("ig-scheduler-cell", !inMonth && "is-outside", sameDay(day, today) && "is-today", inRange && "is-selected", isDropTarget && "is-drop-target"),
              "data-day": dayKey,
              onpointerdown: (e: PointerEvent) => {
                if (!canCreate() || e.button !== 0) return;
                const target = e.target as HTMLElement;
                if (target.closest(".ig-scheduler-event") || target.closest(".ig-scheduler-daynum")) return;
                const startKey = dayKey;
                monthRange({ start: startKey, end: startKey });
                const onMove = (me: PointerEvent) => {
                  const cell = (document.elementFromPoint(me.clientX, me.clientY) as HTMLElement | null)?.closest?.("[data-day]") as HTMLElement | null;
                  const iso = cell?.getAttribute("data-day");
                  if (!iso) return;
                  const a = startKey < iso ? startKey : iso;
                  const b = startKey < iso ? iso : startKey;
                  monthRange({ start: a, end: b });
                };
                const onUp = () => {
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                  const r = monthRange();
                  if (!r) return;
                  openEditor({ start: startOfDay(new Date(r.start)), end: endOfDay(new Date(r.end)), allDay: true, fromMonth: true });
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              },
              onclick: () => {
                if (canCreate()) return;
                const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0, 0, 0);
                const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 10, 0, 0, 0);
                onSlotClick?.(start, end);
              },
            }, [
              h("div", { class: "ig-scheduler-cell-top" }, [
                h("button", { type: "button", class: "ig-scheduler-daynum", onclick: (e: Event) => { e.stopPropagation(); dateState.write(day); viewState.write("day"); } }, dayNum(day, locale)),
              ]),
              h("div", { class: "ig-scheduler-cell-events", style: `padding-top:${laneCount * 1.55}rem;` }, [
                ...visible.map((ev) => eventChip(ev, true)),
                ghostEv ? h("div", { class: "ig-scheduler-event is-compact is-ghost", style: eventVars(ghostEv) }, [h("span", { class: "ig-scheduler-event-title" }, ghostEv.title)]) : null,
                more > 0 ? h("div", { class: "ig-scheduler-more" }, `+${more}`) : null,
              ].filter(Boolean) as Child[]),
            ]);
          });

          const bars = spans.slice(0, lanes.flat().length).map((ev) => {
            const evStart = Math.max(0, Math.round((startOfDay(ev._start).getTime() - weekStart.getTime()) / 86400000));
            const evEnd = Math.min(6, Math.round((startOfDay(ev._end).getTime() - weekStart.getTime()) / 86400000));
            const lane = laneOf.get(ev.id) ?? 0;
            if (lane >= 3) return null;
            const left = (evStart / 7) * 100;
            const width = ((evEnd - evStart + 1) / 7) * 100;
            return h("button", {
              type: "button",
              class: "ig-scheduler-event ig-scheduler-event--span",
              style: `left:calc(${left}% + 2px);width:calc(${width}% - 4px);top:${2.1 + lane * 1.55}rem;${eventVars(ev)}`,
              onclick: (e: Event) => { e.stopPropagation(); if (Date.now() < suppressClickUntil || confirmMove()) return; openEventDetail(ev); },
              onpointerdown: (e: PointerEvent) => startMonthDrag(ev, e),
              title: ev._title || undefined,
            }, [h("span", { class: "ig-scheduler-event-title" }, ev.title)]);
          }).filter(Boolean) as Child[];

          return h("div", { class: "ig-scheduler-week-row" }, [
            h("div", { class: "ig-scheduler-week-cells" }, dayCells),
            ...bars,
          ]);
        });
      }),
    ]);
  };

  const minutesFromPointer = (el: HTMLElement, clientY: number): number => {
    const rect = el.getBoundingClientRect();
    const ratio = clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1);
    const total = (endHour + 1 - startHour) * 60;
    return startHour * 60 + snap(ratio * total, step());
  };

  const renderTimeGrid = (days: Date[]): Element => {
    const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
    const today = startOfDay(new Date());

    const onColPointerDown = (e: PointerEvent, day: Date) => {
      if (!canCreate() || e.button !== 0) return;
      const target = e.target as HTMLElement;
      if (target.closest(".ig-scheduler-event") || target.closest(".ig-scheduler-resize-handle")) return;
      const col = e.currentTarget as HTMLElement;
      const stepMin = step();
      const maxMin = (endHour + 1) * 60;
      const defaultDur = Math.max(stepMin, snap(defaultDuration, stepMin));
      const startMin = clamp(snap(minutesFromPointer(col, e.clientY), stepMin), startHour * 60, maxMin - stepMin);
      const end0 = Math.min(maxMin, startMin + defaultDur);
      const dayKey = startOfDay(day).toISOString();
      rangeSel({ dayKey, startMin, endMin: end0 });
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      const onMove = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        moved = true;
        const cur = clamp(snap(minutesFromPointer(col, ev.clientY), stepMin), startHour * 60, maxMin);
        const a = Math.min(startMin, cur);
        const b = Math.max(startMin + stepMin, cur);
        rangeSel({ dayKey, startMin: a, endMin: Math.max(a + stepMin, b) });
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        const rs = rangeSel();
        if (!rs) return;
        openEditor({ start: withHM(day, rs.startMin), end: withHM(day, Math.max(rs.startMin + stepMin, rs.endMin)), allDay: false });
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

    const startMoveEvent = (e: PointerEvent, ev: NormEvent, day: Date, col: HTMLElement) => {
      if (!canEditEvent(ev) || e.button !== 0) return;
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const stepMin = step();
      const total = (endHour + 1 - startHour) * 60;
      const startMin0 = ev._start.getHours() * 60 + ev._start.getMinutes();
      const endMin0 = sameDay(ev._end, day) ? (ev._end.getHours() * 60 + ev._end.getMinutes()) : (endHour + 1) * 60;
      const duration = Math.max(stepMin, endMin0 - startMin0);
      const rect0 = col.getBoundingClientRect();
      const grabOffset = (clamp((e.clientY - rect0.top) / Math.max(1, rect0.height), 0, 1) * total + startHour * 60) - startMin0;
      let moved = false;
      const resolveDayCol = (clientX: number, clientY: number): { day: Date; col: HTMLElement } => {
        const el = document.elementFromPoint(clientX, clientY)?.closest?.(".ig-scheduler-daycol[data-day]") as HTMLElement | null;
        if (el?.dataset.day) return { day: new Date(el.dataset.day), col: el };
        return { day, col };
      };
      const onMove = (me: PointerEvent) => {
        if (!moved && Math.hypot(me.clientX - startX, me.clientY - startY) < 4) return;
        moved = true;
        const target = resolveDayCol(me.clientX, me.clientY);
        const mins = clamp(minutesFromPointer(target.col, me.clientY) - grabOffset, startHour * 60, (endHour + 1) * 60 - duration);
        const s = Math.min(snap(mins, stepMin), (endHour + 1) * 60 - duration);
        dragGhost({ evId: ev.id, dayKey: startOfDay(target.day).toISOString(), startMin: s, endMin: s + duration });
      };
      const onUp = (me: PointerEvent) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        const g = dragGhost();
        dragGhost(null);
        if (!moved || !g) return; // click => let onclick open popover
        suppressClickUntil = Date.now() + 400;
        const target = resolveDayCol(me.clientX, me.clientY);
        askMove(ev, withHM(startOfDay(target.day), g.startMin));
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

    const startResizeEvent = (e: PointerEvent, ev: NormEvent, day: Date, col: HTMLElement) => {
      if (!canEditEvent(ev) || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const stepMin = step();
      const startMin = ev._start < startOfDay(day) ? startHour * 60 : ev._start.getHours() * 60 + ev._start.getMinutes();
      const onMove = (me: PointerEvent) => {
        const cur = clamp(minutesFromPointer(col, me.clientY), startMin + stepMin, (endHour + 1) * 60);
        dragGhost({ evId: ev.id, dayKey: startOfDay(day).toISOString(), startMin, endMin: Math.max(startMin + stepMin, snap(cur, stepMin)) });
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        const g = dragGhost();
        dragGhost(null);
        if (!g) return;
        suppressClickUntil = Date.now() + 400;
        const newEnd = withHM(day, Math.max(g.startMin + stepMin, g.endMin));
        onEventSave?.({ ...cleanEvent(ev), start: ev._start, end: newEnd });
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

    return h("div", { class: "ig-scheduler-timegrid", style: `--ig-scheduler-days:${days.length};` }, [
      h("div", { class: "ig-scheduler-timegrid-head" }, [
        h("div", { class: "ig-scheduler-gutter ig-scheduler-gutter-head" }),
        ...days.map((day) => h("div", { class: cn("ig-scheduler-dayhead", sameDay(day, today) && "is-today") }, [
          h("div", { class: "ig-scheduler-dayhead-name" }, dayLabel(day, locale)),
          h("button", { type: "button", class: "ig-scheduler-dayhead-num", onclick: () => { dateState.write(day); viewState.write("day"); } }, dayNum(day, locale)),
        ])),
      ]),
      h("div", { class: "ig-scheduler-allday-row" }, [
        h("div", { class: "ig-scheduler-gutter ig-scheduler-allday-label" }, t("ig.allDay")),
        ...days.map((day) => h("div", { class: "ig-scheduler-allday-cell", "data-day": startOfDay(day).toISOString() }, () => {
          const all = getEvents().filter((ev) => ev.allDay && overlapsDay(ev, day));
          return all.map((ev) => eventChip(ev, true));
        })),
      ]),
      h("div", { class: "ig-scheduler-timegrid-body" }, [
        h("div", { class: "ig-scheduler-hours" }, hours.map((hr) => h("div", { class: "ig-scheduler-hour" }, timeLabel(hr)))),
        ...days.map((day) => {
          const dayKey = startOfDay(day).toISOString();
          return h("div", { class: "ig-scheduler-daycol", "data-day": dayKey, onpointerdown: (e: PointerEvent) => onColPointerDown(e, day) }, () => {
            const allBase = getEvents().filter((ev) => !ev.allDay && overlapsDay(ev, day));
            const ghost = dragGhost();
            const ghostEv = ghost && ghost.dayKey === dayKey ? getEvents().find((ev) => ev.id === ghost.evId && !ev.allDay) : null;
            const all = ghostEv && !allBase.some((ev) => ev.id === ghostEv.id) ? [...allBase, ghostEv] : allBase;
            const rs = rangeSel();
            return [
              ...hours.map((hr) => h("div", { class: "ig-scheduler-slot", "data-hour": String(hr), onclick: () => {
                if (canCreate()) return;
                const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hr, 0, 0, 0);
                const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hr + 1, 0, 0, 0);
                onSlotClick?.(start, end);
              } })),
              rs && rs.dayKey === dayKey ? (() => {
                const total = (endHour + 1 - startHour) * 60;
                const top = ((rs.startMin - startHour * 60) / total) * 100;
                const height = ((rs.endMin - rs.startMin) / total) * 100;
                return h("div", { class: "ig-scheduler-selection", style: `top:${top}%;height:${height}%;` });
              })() : null,
              ...all.map((ev) => {
                const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
                const startMin = ev._start < dayStart ? 0 : ev._start.getHours() * 60 + ev._start.getMinutes();
                const endMinRaw = sameDay(ev._end, day) ? ev._end.getHours() * 60 + ev._end.getMinutes() : 24 * 60;
                const minMin = startHour * 60;
                const maxMin = (endHour + 1) * 60;
                const isDraggingThis = ghost && ghost.evId === ev.id;
                if (isDraggingThis && ghost.dayKey !== dayKey) return null; // hide original while dragging to another day
                const g = isDraggingThis && ghost.dayKey === dayKey ? ghost : null;
                const topMin = clamp(g ? g.startMin : startMin, minMin, maxMin);
                const botMin = clamp(g ? g.endMin : endMinRaw, minMin, maxMin);
                if (botMin <= topMin) return null;
                const total = (endHour + 1 - startHour) * 60;
                const top = ((topMin - minMin) / total) * 100;
                const height = Math.max(((botMin - topMin) / total) * 100, 2.5);
                return h("div", { class: cn("ig-scheduler-event is-placed", g && "is-ghost"), style: `top:${top}%;height:${height}%;${eventVars(ev)}`,
                  onclick: (e: Event) => { e.stopPropagation(); if (Date.now() < suppressClickUntil || confirmMove()) return; openEventDetail(ev); },
                  onpointerdown: (e: PointerEvent) => { if (canEditEvent(ev)) startMoveEvent(e, ev, day, (e.currentTarget as HTMLElement).parentElement as HTMLElement); },
                  title: ev._title || undefined,
                }, [
                  h("span", { class: "ig-scheduler-event-time" }, fmtTime(ev._start, locale)),
                  h("span", { class: "ig-scheduler-event-title" }, ev.title),
                  canEditEvent(ev) ? h("span", { class: "ig-scheduler-resize-handle", onpointerdown: (e: PointerEvent) => startResizeEvent(e, ev, day, (e.currentTarget as HTMLElement).closest(".ig-scheduler-daycol") as HTMLElement) }) : null,
                ].filter(Boolean) as Child[]);
              }).filter(Boolean) as Child[],
            ];
          });
        }),
      ]),
    ]);
  };

  const renderWeek = (): Element => renderTimeGrid(getWeekDays(current(), weekStartsOn));
  const renderDayView = (): Element => renderTimeGrid([startOfDay(current())]);

  const renderYear = (): Element => {
    const year = current().getFullYear();
    const today = startOfDay(new Date());
    const months = Array.from({ length: 12 }, (_, i) => new Date(year, i, 1));
    return h("div", { class: "ig-scheduler-year" }, () => {
      const all = getEvents();
      return months.map((monthDate) => {
        const cells = getMonthCells(monthDate, weekStartsOn);
        const weekHead = getWeekDays(monthDate, weekStartsOn);
        return h("div", { class: "ig-scheduler-year-month" }, [
          h("button", { type: "button", class: "ig-scheduler-year-month-title", onclick: () => { dateState.write(monthDate); viewState.write("month"); } }, monthShort(monthDate, locale)),
          h("div", { class: "ig-scheduler-year-weekdays" }, weekHead.map((d) => h("span", { class: "ig-scheduler-year-weekday" }, dayLabel(d, locale).slice(0, 2)))),
          h("div", { class: "ig-scheduler-year-grid" }, cells.map((day) => {
            const inMonth = day.getMonth() === monthDate.getMonth();
            const hasEvents = inMonth && all.some((ev) => overlapsDay(ev, day));
            const isToday = sameDay(day, today);
            const isCurrent = sameDay(day, current());
            return h("button", { type: "button", class: cn("ig-scheduler-year-day", !inMonth && "is-outside", isToday && "is-today", isCurrent && "is-current", hasEvents && "has-events"), onclick: () => { dateState.write(day); viewState.write("day"); } }, [
              h("span", { class: "ig-scheduler-year-daynum" }, String(day.getDate())),
              hasEvents ? h("span", { class: "ig-scheduler-year-dot" }) : null,
            ].filter(Boolean) as Child[]);
          })),
        ]);
      });
    });
  };

  const renderAgenda = (): Element => {
    const start = startOfDay(current());
    const days = Array.from({ length: Math.max(1, agendaDays) }, (_, i) => addDays(start, i));
    const today = startOfDay(new Date());
    return h("div", { class: "ig-scheduler-agenda" }, () => {
      const all = getEvents().slice().sort((a, b) => a._start.getTime() - b._start.getTime() || a._end.getTime() - b._end.getTime());
      const groups = days.map((day) => ({ day, items: all.filter((ev) => overlapsDay(ev, day)) })).filter((g) => g.items.length > 0);
      if (groups.length === 0) return h("div", { class: "ig-scheduler-agenda-empty" }, t("ig.noEvents"));
      return groups.map(({ day, items }) => h("div", { class: cn("ig-scheduler-agenda-group", sameDay(day, today) && "is-today") }, [
        h("div", { class: "ig-scheduler-agenda-date" }, [
          h("button", { type: "button", class: "ig-scheduler-agenda-date-btn", onclick: () => { dateState.write(day); viewState.write("day"); } }, [
            h("span", { class: "ig-scheduler-agenda-weekday" }, dayLabel(day, locale)),
            h("span", { class: "ig-scheduler-agenda-daynum" }, dayNum(day, locale)),
            h("span", { class: "ig-scheduler-agenda-month" }, monthLabel(day, locale)),
          ]),
        ]),
        h("div", { class: "ig-scheduler-agenda-items" }, items.map((ev) => h("button", { type: "button", class: cn("ig-scheduler-agenda-item", ev.allDay && "is-allday"), style: eventVars(ev), onclick: () => openEventDetail(ev) }, [
          h("span", { class: "ig-scheduler-agenda-time" }, ev.allDay ? t("ig.allDay") : `${fmtTime(ev._start, locale)}${ev.end ? ` – ${fmtTime(ev._end, locale)}` : ""}`),
          h("span", { class: "ig-scheduler-agenda-title" }, ev.title),
          tagsRow(ev),
        ].filter(Boolean) as Child[]))),
      ]));
    });
  };

  const views: SchedulerView[] = ["month", "week", "day", "year", "agenda"];
  const viewLabel = (name: SchedulerView): (() => string) => t(name === "month" ? "ig.month" : name === "week" ? "ig.week" : name === "day" ? "ig.day" : name === "year" ? "ig.year" : "ig.agenda");

  const detailWinbox = Winbox(
    {
      open: () => detailOpen(),
      onOpenChange: (o) => { detailOpen(o); if (!o) selected(null); },
      title: () => selected()?._title || t("ig.newEvent")(),
      defaultSize: { width: 360, height: 280 },
    },
    () => {
      const ev = selected();
      if (!ev) return null;
      const cal = ev.calendarId ? findCalendar(ev.calendarId) : undefined;
      const color = tagAccent(ev) ?? cal?.color;
      return h("div", { class: "ig-scheduler-event-detail" }, [
        h("div", { class: "ig-scheduler-event-detail-head" }, [
          h("span", { class: "ig-scheduler-event-dot", style: color ? `background:${color};` : "" }),
          h("div", { class: "ig-scheduler-event-detail-title" }, ev.title),
        ]),
        h("div", { class: "ig-scheduler-event-detail-meta" }, ev.allDay ? t("ig.allDay")() : `${fmtDateTime(ev._start, locale)} – ${fmtDateTime(ev._end, locale)}`),
        cal ? h("div", { class: "ig-scheduler-event-detail-calendar" }, [
          cal.color ? Tag({ variant: "outline", color: cal.color }, cal.name) : Tag({ variant: "outline" }, cal.name),
        ]) : null,
        ev._description ? h("div", { class: "ig-scheduler-event-detail-desc" }, ev.description) : null,
        tagsRow(ev),
        canEditEvent(ev) ? h("div", { class: "ig-scheduler-event-detail-actions" }, [
          Button({ size: "sm", variant: "outline", onclick: () => openEditor({ ...cleanEvent(ev), title: ev._title, description: ev._description, start: ev._start, end: ev._end }) }, t("ig.editEvent")),
          Button({ size: "sm", variant: "ghost", onclick: () => { const cur = selected(); detailOpen(false); if (cur) confirmDelete(cleanEvent(cur)); } }, t("ig.delete")),
        ]) : null,
      ].filter(Boolean) as Child[]);
    },
  );

  const confirmDialog = Dialog({
    open: () => !!confirmMove(),
    onOpenChange: (o) => { if (!o) confirmMove(null); },
    title: t("ig.moveEvent"),
    description: () => { const m = confirmMove(); return m ? t("ig.moveEventConfirm", { title: m.ev._title || t("ig.newEvent")(), date: fmtDateTime(m.start, locale) })() : ""; },
    footer: h("div", { class: "ig-scheduler-event-detail-actions" }, [
      Button({ variant: "outline", onclick: () => confirmMove(null) }, t("ig.cancel")),
      Button({ onclick: applyMove }, t("ig.confirm")),
    ]),
  });

  const toggleTag = (label: string) => {
    draftTags(draftTags().includes(label) ? draftTags().filter((x) => x !== label) : [...draftTags(), label]);
  };

  /** Tag catalog mutations (manage-tags dialog): update locally and notify via onTagsChange. */
  const setTagDefs = (next: CalendarEventTag[]) => tagDefsState.write(next);

  // ---- tools: manage tags ----
  const tagDraft = signal<CalendarEventTag[]>([]);
  const newTagName = signal("");
  const newTagColor = signal("#3b82f6");
  const openTagsDialog = () => {
    toolsOpen(false);
    tagDraft(tagDefsState.read().map((d) => ({ ...d })));
    newTagName("");
    tagsDialogOpen(true);
  };
  const addDraftTag = () => {
    const label = newTagName().trim();
    if (!label || tagDraft().some((d) => d.label === label)) return;
    tagDraft([...tagDraft(), { label, color: newTagColor() }]);
    newTagName("");
  };
  const tagsDialog = Dialog(
    {
      open: () => tagsDialogOpen(),
      onOpenChange: (o) => { if (!o) tagsDialogOpen(false); },
      title: t("ig.manageTags"),
      footer: h("div", { class: "ig-scheduler-event-detail-actions" }, [
        Button({ variant: "outline", onclick: () => tagsDialogOpen(false) }, t("ig.cancel")),
        Button({ onclick: () => { setTagDefs(tagDraft()); tagsDialogOpen(false); } }, t("ig.save")),
      ]),
    },
    () => h("div", { class: "ig-scheduler-manage" }, [
      h("div", { class: "ig-scheduler-manage-list" }, () => tagDraft().map((def, i) => h("div", { class: "ig-scheduler-manage-row" }, [
        Input({ value: () => tagDraft()[i]?.label ?? "", oninput: (e: any) => { const val = (e.target as HTMLInputElement).value; tagDraft(tagDraft().map((d, j) => (j === i ? { ...d, label: val } : d))); } }),
        ColorPicker({ value: () => tagDraft()[i]?.color ?? "#3b82f6", onValueChange: (c: string) => tagDraft(tagDraft().map((d, j) => (j === i ? { ...d, color: c } : d))) }),
        Button({ variant: "ghost", size: "icon", "aria-label": t("ig.delete")(), onclick: () => tagDraft(tagDraft().filter((_, j) => j !== i)) }, "×"),
      ]))),
      h("div", { class: "ig-scheduler-manage-row" }, [
        Input({ value: () => newTagName(), oninput: (e: any) => newTagName((e.target as HTMLInputElement).value), placeholder: t("ig.addTag")(), onkeydown: (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); addDraftTag(); } } }),
        ColorPicker({ value: () => newTagColor(), onValueChange: (c: string) => newTagColor(c) }),
        Button({ variant: "outline", size: "sm", onclick: addDraftTag }, t("ig.add")),
      ]),
    ]),
  );

  // ---- tools: manage calendars (local overrides; onCalendarUpdate for persistence) ----
  const calNameDraft = signal<Record<string, string>>({});
  const calColorDraft = signal<Record<string, string>>({});
  const openCalendarsDialog = () => {
    toolsOpen(false);
    const names: Record<string, string> = {};
    const colors: Record<string, string> = {};
    for (const c of getCalendars()) { names[c.id] = c.name; if (c.color) colors[c.id] = c.color!; }
    calNameDraft(names);
    calColorDraft(colors);
    calendarsDialogOpen(true);
  };
  const applyCalendarOverrides = () => {
    const names = calNameDraft();
    const colors = calColorDraft();
    const ov = calOverrides();
    const next: Record<string, { name?: string; color?: string }> = { ...ov };
    for (const c of readProp(calendars, [])) {
      const patch: { name?: string; color?: string } = {};
      if (names[c.id] !== undefined && names[c.id] !== c.name) patch.name = names[c.id];
      if (colors[c.id] !== undefined && colors[c.id] !== c.color) patch.color = colors[c.id];
      if (Object.keys(patch).length) {
        next[c.id] = { ...next[c.id], ...patch };
        onCalendarUpdate?.({ ...c, ...patch });
      }
    }
    calOverrides(next);
    calendarsDialogOpen(false);
  };
  const calendarsDialog = Dialog(
    {
      open: () => calendarsDialogOpen(),
      onOpenChange: (o) => { if (!o) calendarsDialogOpen(false); },
      title: t("ig.manageCalendars"),
      footer: h("div", { class: "ig-scheduler-event-detail-actions" }, [
        Button({ variant: "outline", onclick: () => calendarsDialogOpen(false) }, t("ig.cancel")),
        Button({ onclick: applyCalendarOverrides }, t("ig.save")),
      ]),
    },
    () => h("div", { class: "ig-scheduler-manage" }, [
      h("div", { class: "ig-scheduler-manage-list" }, () => getCalendars().map((c) => h("div", { class: "ig-scheduler-manage-row" }, [
        c.readOnly
          ? [
              h("span", { class: "ig-scheduler-manage-name" }, [
                c.color ? h("span", { class: "ig-scheduler-manage-swatch", style: `background:${c.color};` }) : null,
                c.name,
              ]),
              Tag({ variant: "outline" }, t("ig.readOnly")()),
            ]
          : [
              Input({ value: () => calNameDraft()[c.id] ?? c.name, oninput: (e: any) => { const val = (e.target as HTMLInputElement).value; calNameDraft({ ...calNameDraft(), [c.id]: val }); } }),
              ColorPicker({ value: () => calColorDraft()[c.id] ?? c.color ?? "#3b82f6", onValueChange: (col: string) => calColorDraft({ ...calColorDraft(), [c.id]: col }) }),
            ],
      ]))),
    ]),
  );

  // ---- tools: visible-calendar filter + launcher popover ----
  const toggleCalendarVisible = (id: string) => {
    const all = getCalendars().map((c) => c.id);
    const cur = visibleCalState.read();
    const next = cur ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : all.filter((x) => x !== id);
    visibleCalState.write(next.length === all.length ? undefined : next);
  };
  const toolsPopover = Popover(
    {
      trigger: Button({ variant: "ghost", size: "icon", "aria-label": t("ig.tools")() }, Icon({ name: "settings", size: 16 })),
      open: () => toolsOpen(),
      onOpenChange: (o) => toolsOpen(o),
      align: "end",
      class: "ig-scheduler-tools-popover",
    },
    () => h("div", { class: "ig-scheduler-tools-panel" }, [
      h("div", { class: "ig-scheduler-tools-section" }, [
        h("div", { class: "ig-scheduler-tools-heading" }, t("ig.tags")),
        Button({ variant: "outline", size: "sm", onclick: openTagsDialog }, t("ig.manageTags")),
      ]),
      h("div", { class: "ig-scheduler-tools-section" }, [
        h("div", { class: "ig-scheduler-tools-heading" }, t("ig.calendar")),
        Button({ variant: "outline", size: "sm", onclick: openCalendarsDialog }, t("ig.manageCalendars")),
      ]),
      h("div", { class: "ig-scheduler-tools-sep" }),
      h("div", { class: "ig-scheduler-tools-section" }, [
        h("div", { class: "ig-scheduler-tools-heading" }, t("ig.visibleCalendars")),
        Select({
          multiple: true,
          items: getCalendars().map((c) => ({ value: c.id, icon: calIcon(c), label: c.readOnly ? `${c.name} · ${t("ig.readOnly")()}` : c.name })),
          value: () => visibleCalState.read() ?? getCalendars().map((c) => c.id),
          onValueChange: (val: unknown) => {
            const ids = (Array.isArray(val) ? val : [val]).map(String);
            const all = getCalendars();
            visibleCalState.write(ids.length === all.length ? undefined : ids);
          },
        }),
      ]),
    ]),
  );

  const editorWinbox = Winbox(
    {
      open: () => editorOpen(),
      onOpenChange: (o) => { if (!o) closeEditor(); else editorOpen(true); },
      title: () => (editing() ? t("ig.editEvent")() : t("ig.newEvent")()),
      defaultSize: { width: 460, height: 560 },
      footer: h("div", { class: "ig-scheduler-event-detail-actions" }, [
        Button({ variant: "outline", onclick: closeEditor }, t("ig.cancel")),
        Button({ onclick: saveEditor, disabled: () => !draftTitle().trim() }, t("ig.save")),
      ]),
    },
    () => {
      const calList = getCalendars();
      return h("div", { class: "ig-scheduler-form" }, [
        h("label", { class: "ig-scheduler-field" }, [
          h("span", { class: "ig-scheduler-label" }, [t("ig.eventTitle"), " *"]),
          Input({ value: () => draftTitle(), oninput: (e: any) => draftTitle((e.target as HTMLInputElement).value), placeholder: t("ig.newEvent")(), required: true }),
        ]),
        showField("description") ? h("label", { class: "ig-scheduler-field" }, [
          h("span", { class: "ig-scheduler-label" }, "Description"),
          Textarea({ value: () => draftDescription(), oninput: (e: any) => draftDescription((e.target as HTMLTextAreaElement).value), placeholder: "Description (optional)", rows: 3 }),
        ]) : null,
        showField("calendar") && calList.length > 1 ? h("div", { class: "ig-scheduler-field" }, [
          h("span", { class: "ig-scheduler-label" }, t("ig.calendar")),
          Select({
            items: calList.map((c) => ({ value: c.id, icon: calIcon(c), label: c.readOnly ? `${c.name} · ${t("ig.readOnly")()}` : c.name, disabled: !!c.readOnly })),
            value: () => draftCalendarId() ?? calList[0]?.id ?? "",
            onValueChange: (val: unknown) => {
              draftCalendarId(String(Array.isArray(val) ? val[0] : val));
            },
          }),
        ]) : null,
        h("div", { class: "ig-scheduler-field" }, [
          h("div", { class: "ig-scheduler-field-row ig-scheduler-field-row--between" }, [
            h("span", { class: "ig-scheduler-label" }, "Date / time"),
            h("label", { class: "ig-scheduler-check" }, [Checkbox({ checked: () => draftAllDay(), onCheckedChange: (v: boolean) => draftAllDay(v) }), h("span", {}, t("ig.allDay"))]),
          ]),
          draftAllDay()
            ? DatePickerRange({ value: () => draftRange(), onValueChange: (r: any) => draftRange(r) })
            : DatePickerRange({ value: () => draftRange(), onValueChange: (r: any) => draftRange(r), time: true }),
        ]),
        showField("tags") ? h("div", { class: "ig-scheduler-field" }, [
          h("span", { class: "ig-scheduler-label" }, t("ig.tags")),
          tagDefsState.read().length
            ? h("div", { class: "ig-scheduler-tags ig-scheduler-tags--toggle" }, () =>
                tagDefsState.read().map((def) => {
                  const active = draftTags().includes(def.label);
                  return h("button", {
                    type: "button",
                    class: cn("ig-scheduler-tag-toggle", active && "is-active"),
                    style: def.color ? `--ig-tag-color:${def.color};` : "",
                    "aria-pressed": active ? "true" : "false",
                    onclick: () => toggleTag(def.label),
                  }, Tag({ variant: active ? "default" : "outline", color: def.color }, def.label));
                })
              )
            : null,
        ]) : null,
        showField("reminders") ? h("div", { class: "ig-scheduler-field" }, [
          h("span", { class: "ig-scheduler-label" }, t("ig.reminder")),
          Select({
            items: [
              { value: "none", label: t("ig.reminderNone")() },
              { value: "10", label: t("ig.reminder10m")() },
              { value: "30", label: t("ig.reminder30m")() },
              { value: "60", label: t("ig.reminder1h")() },
              { value: "1440", label: t("ig.reminder1d")() },
            ],
            value: () => (draftReminder() == null ? "none" : String(draftReminder())),
            onValueChange: (val: unknown) => {
              const raw = String(Array.isArray(val) ? val[0] : val);
              draftReminder(raw === "none" ? null : Number(raw));
            },
          }),
        ]) : null,
      ].filter(Boolean) as Child[]);
    },
  );

  const deleteEventDialog = ConfirmDialog({
    open: () => confirmDelete() !== null,
    onOpenChange: (value: boolean) => {
      if (!value) confirmDelete(null);
    },
    title: t("ig.deleteEvent"),
    description: t("ig.deleteEventConfirm"),
    confirmLabel: t("ig.delete"),
    onConfirm: () => {
      const event = confirmDelete();
      confirmDelete(null);
      if (event) onEventDelete?.(event);
    },
  });

  return h("div", { ...rest, class: mergeClass("ig-scheduler", cls) }, [
    Toolbar({ class: "ig-scheduler-toolbar" }, [
      Toolbar({ group: true, class: "ig-scheduler-nav" }, [
        Button({ variant: "outline", size: "sm", onclick: goToday }, t("ig.today")),
        Button({ variant: "ghost", size: "icon", onclick: goPrev, "aria-label": t("ig.previous")() }, "‹"),
        Button({ variant: "ghost", size: "icon", onclick: goNext, "aria-label": t("ig.next")() }, "›"),
        h("div", { class: "ig-scheduler-title" }, headerTitle),
      ]),
      Toolbar({ group: true, class: "ig-scheduler-toolbar-end" }, [
        ToggleGroup({
          size: "sm",
          variant: "outline",
          items: () => views.map((name) => ({ value: name, label: viewLabel(name) })),
          value: () => viewState.read(),
          // Single-select group: clicking the active view would deselect it ("") — keep it pinned.
          onValueChange: (val) => {
            if (val) viewState.write(val as SchedulerView);
          },
        }),
        toolsPopover,
      ]),
    ]),
    h("div", { class: "ig-scheduler-body" }, () => {
      const viewName = v();
      if (viewName === "day") return renderDayView();
      if (viewName === "week") return renderWeek();
      if (viewName === "year") return renderYear();
      if (viewName === "agenda") return renderAgenda();
      return renderMonth();
    }),
    detailWinbox,
    confirmDialog,
    editorWinbox,
    tagsDialog,
    calendarsDialog,
    deleteEventDialog,
  ]);
}
