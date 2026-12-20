import type { ComponentPage } from "../page.ts";

export const schedulerPage: ComponentPage = {
  id: "scheduler",
  title: "Scheduler",
  description:
    "Full calendar for agendas and events with month, week, day, year and agenda views.",
  demos: [
    {
      id: "basic",
      label: "Month view",
      code: `const today = new Date();
const y = today.getFullYear();
const m = today.getMonth();
const d = today.getDate();

const events = signal([
  { id: "1", title: "Team standup", start: new Date(y, m, d, 9, 0), end: new Date(y, m, d, 9, 30), color: "oklch(0.62 0.2 250)" },
  { id: "2", title: "Design review", start: new Date(y, m, d, 12, 0), end: new Date(y, m, d, 13, 30), color: "oklch(0.68 0.17 40)" },
  { id: "3", title: "Sprint planning", start: new Date(y, m, d + 2, 10, 0), end: new Date(y, m, d + 2, 11, 30), color: "oklch(0.7 0.16 155)" },
  { id: "4", title: "Conference", start: new Date(y, m, d + 4), end: new Date(y, m, d + 6, 23, 59), allDay: true, color: "oklch(0.64 0.18 300)" },
]);

const upsert = (ev) => {
  const list = events();
  const i = list.findIndex((x) => x.id === ev.id);
  events(i >= 0 ? list.map((x) => (x.id === ev.id ? ev : x)) : [...list, ev]);
};

return Scheduler({
  events,
  onEventSave: upsert,
  onEventDelete: (ev) => events(events().filter((x) => x.id !== ev.id)),
});`,
    },
    {
      id: "week",
      label: "Week view",
      code: `const today = new Date();
const y = today.getFullYear();
const m = today.getMonth();
const d = today.getDate();

const events = signal([
  { id: "1", title: "Team standup", start: new Date(y, m, d, 9, 0), end: new Date(y, m, d, 9, 30), color: "oklch(0.62 0.2 250)", tags: [{ label: "team", variant: "info" }] },
  { id: "2", title: "Design review", start: new Date(y, m, d, 12, 0), end: new Date(y, m, d, 13, 30), color: "oklch(0.68 0.17 40)" },
  { id: "3", title: "Sprint planning", start: new Date(y, m, d + 1, 10, 0), end: new Date(y, m, d + 1, 11, 30), color: "oklch(0.7 0.16 155)" },
]);

const upsert = (ev) => {
  const list = events();
  const i = list.findIndex((x) => x.id === ev.id);
  events(i >= 0 ? list.map((x) => (x.id === ev.id ? ev : x)) : [...list, ev]);
};

return Scheduler({
  view: "week",
  events,
  onEventSave: upsert,
  onEventDelete: (ev) => events(events().filter((x) => x.id !== ev.id)),
});`,
    },
    {
      id: "views",
      label: "Views",
      code: `const today = new Date();
const y = today.getFullYear();
const m = today.getMonth();
const d = today.getDate();
const view = signal("week");

const events = [
  { id: "1", title: "Kickoff", start: new Date(y, m, d, 9, 0), end: new Date(y, m, d, 10, 0), color: "oklch(0.62 0.2 250)" },
  { id: "2", title: "Lunch", start: new Date(y, m, d, 13, 0), end: new Date(y, m, d, 14, 0), color: "oklch(0.72 0.16 80)" },
  { id: "3", title: "1:1", start: new Date(y, m, d + 1, 15, 0), end: new Date(y, m, d + 1, 15, 30), color: "oklch(0.7 0.16 155)" },
  { id: "4", title: "Release day", start: new Date(y, m, d + 3), allDay: true, color: "oklch(0.64 0.18 20)" },
];

return div({ class: "flex flex-col gap-3" }, [
  Scheduler({
    view,
    onViewChange: (next) => view(next),
    events,
    date: today,
  }),
  p({ class: "demo-desc" }, () => "Current view: " + view()),
]);`,
    },
    {
      id: "agenda",
      label: "Agenda view",
      code: `const today = new Date();
const y = today.getFullYear();
const m = today.getMonth();
const d = today.getDate();

const events = [
  { id: "1", title: "Project kickoff", start: new Date(y, m, d, 9, 30), end: new Date(y, m, d, 10, 30), color: "oklch(0.62 0.2 250)" },
  { id: "2", title: "Client call", start: new Date(y, m, d, 14, 0), end: new Date(y, m, d, 15, 0), color: "oklch(0.68 0.17 40)" },
  { id: "3", title: "Team offsite", start: new Date(y, m, d + 2), allDay: true, color: "oklch(0.7 0.16 155)" },
  { id: "4", title: "Retrospective", start: new Date(y, m, d + 5, 16, 0), end: new Date(y, m, d + 5, 17, 0), color: "oklch(0.64 0.18 300)" },
  { id: "5", title: "Planning", start: new Date(y, m, d + 12, 11, 0), end: new Date(y, m, d + 12, 12, 0), color: "oklch(0.66 0.17 200)" },
];

return Scheduler({
  view: "agenda",
  date: today,
  events,
  agendaDays: 30,
});`,
    },
    {
      id: "year",
      label: "Year view",
      code: `const today = new Date();
const y = today.getFullYear();
const m = today.getMonth();
const d = today.getDate();

const events = [
  { id: "1", title: "Launch", start: new Date(y, m, d) },
  { id: "2", title: "Review", start: new Date(y, m, d + 7) },
  { id: "3", title: "Quarter close", start: new Date(y, m + 1, 15) },
  { id: "4", title: "Offsite", start: new Date(y, m + 2, 10) },
];

return Scheduler({
  view: "year",
  date: today,
  events,
});`,
    },
  ],
  props: [
    { name: "view", type: "\"month\" | \"week\" | \"day\" | \"year\" | \"agenda\" | (() => …)", default: "\"month\"", description: "Active view." },
    { name: "date", type: "Date | (() => Date)", description: "Current date / anchor date for the view." },
    { name: "events", type: "CalendarEvent[] | (() => CalendarEvent[])", description: "Events to render. Each event has id, title, start, optional end/allDay/color/tags/data." },
    { name: "weekStartsOn", type: "0..6", default: "1", description: "First day of the week (0 = Sunday)." },
    { name: "startHour / endHour", type: "number", default: "7 / 20", description: "Visible hour range for week/day time grid." },
    { name: "agendaDays", type: "number", default: "30", description: "Number of days shown in agenda view." },
    { name: "editable", type: "boolean | (() => boolean)", description: "Enables edit mode (create, drag with confirmation, resize, edit/delete)." },
    { name: "locale", type: "string", description: "Locale for labels and date formatting." },
  ],
  events: [
    { name: "onViewChange", type: "(view: SchedulerView) => void", description: "Called when the view changes." },
    { name: "onDateChange", type: "(date: Date) => void", description: "Called when the current date changes." },
    { name: "onEventClick", type: "(event: CalendarEvent) => void", description: "Called when an event is clicked." },
    { name: "onSlotClick", type: "(start: Date, end: Date) => void", description: "Called when an empty slot/cell is clicked." },
    { name: "onEventSave", type: "(event: CalendarEvent) => void", description: "Called when an event is created, edited, moved or resized." },
    { name: "onEventDelete", type: "(event: CalendarEvent) => void", description: "Called when an event is deleted from the event popover." },
  ],
};
