import type { ComponentPage } from "../page.ts";

export const calendarPage: ComponentPage = {
  id: "calendar",
  title: "Calendar",
  description:
    "Monthly grid of days with single selection. Double arrows change the year.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `const date = signal(new Date());

return div({ class: "flex flex-col gap-3" }, [
  Calendar({ value: date, onValueChange: (d) => date(d) }),
  p({ class: "demo-desc" }, () => "Selected: " + (date()?.toDateString() ?? "none")),
]);`,
    },
    {
      id: "week-start",
      label: "Week start",
      code: `const sample = (label, weekStartsOn) =>
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, label),
    Calendar({ weekStartsOn }),
  ]);

return div({ class: "flex flex-wrap gap-6" }, [
  sample("Monday first", 1),
  sample("Sunday first", 0),
  sample("Saturday first", 6),
]);`,
    },
    {
      id: "range",
      label: "Range",
      code: `const range = signal(null);

const readout = () => {
  const r = range();
  if (!r || !r.from) return "Pick a range";
  return r.from.toDateString() + " → " + (r.to ? r.to.toDateString() : "…");
};

return div({ class: "flex flex-col gap-3" }, [
  CalendarRange({
    value: range,
    onValueChange: (next) => range(next),
  }),
  p({ class: "demo-desc" }, readout),
]);`,
    },
    {
      id: "bounds",
      label: "Date bounds",
      code: `const today = new Date();
const max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);

return Calendar({ min: today, max });`,
    },
  ],
  props: [
    { name: "value", type: "Date | null | (() => …)", description: "Controlled or initial date (CalendarRange uses DateRange | null)." },
    { name: "defaultMonth", type: "Date", description: "Month shown initially (defaults to today)." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "0", description: "First day of the week; 0 = Sunday." },
    { name: "locale", type: "string", description: "Locale used for month/weekday labels." },
    { name: "min / max", type: "Date", description: "Selectable date bounds." },
    { name: "CalendarRange", type: "CalendarRangeProps", description: "Range variant: value is DateRange | null and onValueChange receives DateRange." },
  ],
  events: [
    { name: "onValueChange", type: "(date: Date) => void", description: "Called when a day is chosen (CalendarRange receives a DateRange)." },
  ],
};
