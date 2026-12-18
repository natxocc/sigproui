import type { ComponentPage } from "../page.ts";

export const datePickerRangePage: ComponentPage = {
  id: "date-picker-range",
  title: "DatePickerRange",
  description:
    "Click the start date and then the end date; hovering previews the range. On narrow screens the presets move to a scrollable top row.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `const range = signal(null);

const readout = () => {
  const r = range();
  if (!r || !r.from) return "Pick a range";
  return r.from.toLocaleDateString() + " → " + (r.to ? r.to.toLocaleDateString() : "…");
};

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePickerRange({
    value: range,
    onValueChange: (r) => range(r),
  }),
  p({ class: "demo-desc" }, readout),
]);`,
    },
    {
      id: "presets",
      label: "With presets",
      code: `const now = new Date();
const daysAgo = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
const today = daysAgo(0);
const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

const range = signal({ from: daysAgo(3), to: today });

const readout = () => {
  const r = range();
  if (!r || (!r.from && !r.to)) return "range = null";
  if (!r.from || !r.to) return "range = " + (r.from ?? r.to).toLocaleDateString() + " → …";
  return "range = " + r.from.toLocaleDateString() + " → " + r.to.toLocaleDateString();
};

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePickerRange({
    value: range,
    onValueChange: (r) => range(r),
    presets: [
      { label: "Today", range: () => ({ from: today, to: today }) },
      { label: "Last 7 days", range: () => ({ from: daysAgo(6), to: today }) },
      { label: "This month", range: () => ({ from: monthStart, to: today }) },
    ],
  }),
  p({ class: "demo-desc" }, readout),
]);`,
    },
  ],
  props: [
    { name: "value", type: "DateRange | null | (() => …)", description: "Controlled range (reactive getter) or initial value." },
    { name: "presets", type: "{ label: string; range: () => DateRange }[]", description: "Quick links next to the calendar." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "0", description: "First day of the week; 0 = Sunday." },
    { name: "placeholder", type: "string", description: "Text when there is no range." },
    { name: "locale", type: "string", description: "Locale used to format dates and the calendar." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger size." },
  ],
  events: [
    { name: "onValueChange", type: "(range: DateRange) => void", description: "Called when the range is completed." },
  ],
};
