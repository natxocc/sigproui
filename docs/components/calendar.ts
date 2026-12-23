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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Calendar } from "sigproui";

const date = signal(new Date());

return div({ class: "flex flex-col gap-3" }, [
  Calendar({ value: date, onValueChange: (d) => date(d) }),
  p({ class: "demo-desc" }, () => "Selected: " + (date()?.toDateString() ?? "none")),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Calendar } from "sigproui";

return div({ class: "flex flex-wrap gap-6 items-start" }, [
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Small"),
    Calendar({ size: "sm" }),
  ]),
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Default"),
    Calendar(),
  ]),
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Large"),
    Calendar({ size: "lg" }),
  ]),
]);`,
    },
    {
      id: "week-start",
      label: "Week start",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Calendar } from "sigproui";

const sample = (label, weekStartsOn) =>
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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { CalendarRange } from "sigproui";

const range = signal(null);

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
      code: `// import { Calendar } from "sigproui";

const today = new Date();
const max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);

return Calendar({ min: today, max });`,
    },
    {
      id: "time",
      label: "With hours (time)",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Calendar, CalendarRange } from "sigproui";

const date = signal(null);
const range = signal(null);

const fmt = (d) => (d ? d.toLocaleString() : "none");

return div({ class: "flex flex-wrap gap-6 items-start" }, [
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Calendar + hour slider"),
    Calendar({ value: date, onValueChange: (d) => date(d), time: true }),
    p({ class: "demo-desc" }, () => "Selected: " + fmt(date())),
  ]),
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Range + two sliders"),
    CalendarRange({ value: range, onValueChange: (r) => range(r), time: true }),
    p({ class: "demo-desc" }, () => {
      const r = range();
      return r && r.from ? fmt(r.from) + " → " + (r.to ? fmt(r.to) : "…") : "none";
    }),
  ]),
]);`,
    },
  ],
  usage: "Calendar({ PROPS, EVENTS }) · CalendarRange({ PROPS, EVENTS })",
  props: [
    { name: "value", type: "Date | null | (() => …)", description: "Controlled or initial date (CalendarRange uses DateRange | null)." },
    { name: "defaultMonth", type: "Date", description: "Month shown initially (defaults to today)." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "0", description: "First day of the week; 0 = Sunday." },
    { name: "locale", type: "string", description: "Locale used for month/weekday labels." },
    { name: "min / max", type: "Date", description: "Selectable date bounds (day granularity)." },
    { name: "time", type: "boolean", description: "Show an hour slider below the grid (0–23h, step 1h); picked dates carry the hour. CalendarRange shows one slider per endpoint." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Grid scale (compact, default or roomy)." },
    { name: "CalendarRange", type: "CalendarRangeProps", description: "Range variant: value is DateRange | null and onValueChange receives DateRange." },
  ],
  events: [
    { name: "onValueChange", type: "(date: Date) => void", description: "Called when a day is chosen (CalendarRange receives a DateRange)." },
  ],
};
