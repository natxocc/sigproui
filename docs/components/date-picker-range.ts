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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePickerRange } from "sigproui";

const range = signal(null);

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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePickerRange } from "sigproui";

const now = new Date();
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
    {
      id: "time",
      label: "With hours (time)",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePickerRange } from "sigproui";

const range = signal(null);

const fmt = (d) => (d ? d.toLocaleString() : "…");

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePickerRange({
    value: range,
    onValueChange: (r) => range(r),
    time: true,
  }),
  p({ class: "demo-desc" }, () => {
    const r = range();
    return r && r.from ? fmt(r.from) + " → " + fmt(r.to) : "range = null";
  }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePickerRange } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  DatePickerRange({ size: "sm", placeholder: "Small" }),
  DatePickerRange({ placeholder: "Default" }),
  DatePickerRange({ size: "lg", placeholder: "Large" }),
]);`,
    },
    {
      id: "custom-trigger",
      label: "Custom trigger",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, DatePickerRange } from "sigproui";

const range = signal(null);

return DatePickerRange({
  value: range,
  onValueChange: (r) => range(r),
  trigger: ({ label, isPlaceholder }) =>
    Button(
      { variant: "outline" },
      () => (isPlaceholder() ? "Pick a range" : label()),
    ),
});`,
    },
    {
      id: "in-winbox",
      label: "Inside Winbox",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, DatePickerRange, Winbox } from "sigproui";

const open = signal(false);
const openTime = signal(false);

const readout = (range) => () => {
  const r = range();
  if (!r || !r.from) return "Pick a range";
  return r.from.toLocaleString() + " → " + (r.to ? r.to.toLocaleString() : "…");
};

const range = signal(null);
const rangeTime = signal(null);

return div([
  div({ class: "flex flex-wrap gap-2" }, [
    Button({ onclick: () => open(true) }, "Open Winbox"),
    Button({ variant: "outline", onclick: () => openTime(true) }, "Open Winbox (with time)"),
  ]),
  Winbox({
    open,
    onOpenChange: (v) => open(v),
    title: "Pick a range",
    defaultPosition: { x: 40, y: 80 },
    defaultSize: { width: 420, height: 320 },
  },
    DatePickerRange({
      value: range,
      onValueChange: (r) => range(r),
      placeholder: "Choose a range…",
    }),
    p({ class: "demo-desc" }, readout(range)),
  ),
  Winbox({
    open: openTime,
    onOpenChange: (v) => openTime(v),
    title: "Pick a range (with time)",
    defaultPosition: { x: 80, y: 120 },
    defaultSize: { width: 460, height: 380 },
  },
    DatePickerRange({
      value: rangeTime,
      onValueChange: (r) => rangeTime(r),
      time: true,
      placeholder: "Choose a range…",
    }),
    p({ class: "demo-desc" }, readout(rangeTime)),
  ),
]);`,
    },
    {
      id: "in-dialog",
      label: "Inside Dialog",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, DatePickerRange, Dialog } from "sigproui";

const open = signal(false);
const openTime = signal(false);
const range = signal(null);
const rangeTime = signal(null);

const readout = (range) => () => {
  const r = range();
  if (!r || !r.from) return "Pick a range";
  return r.from.toLocaleString() + " → " + (r.to ? r.to.toLocaleString() : "…");
};

const pickerBody = (value, withTime, onClose) =>
  div({ class: "flex flex-col gap-3 items-start" }, [
    DatePickerRange({
      value,
      onValueChange: (r) => value(r),
      time: withTime,
      placeholder: "Choose a range…",
    }),
    p({ class: "demo-desc" }, readout(value)),
    Button({ variant: "outline", onclick: onClose }, "Close"),
  ]);

return div([
  div({ class: "flex flex-wrap gap-2" }, [
    Button({ onclick: () => open(true) }, "Open Dialog"),
    Button({ variant: "outline", onclick: () => openTime(true) }, "Open Dialog (with time)"),
  ]),
  Dialog(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Pick a range",
    },
    pickerBody(range, false, () => open(false)),
  ),
  Dialog(
    {
      open: openTime,
      onOpenChange: (v) => openTime(v),
      title: "Pick a range (with time)",
    },
    pickerBody(rangeTime, true, () => openTime(false)),
  ),
]);`,
    },
  ],
  props: [
    { name: "value", type: "DateRange | null | (() => …)", description: "Controlled range (reactive getter) or initial value." },
    { name: "presets", type: "{ label: string; range: () => DateRange }[]", description: "Quick links next to the calendar." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "0", description: "First day of the week; 0 = Sunday." },
    { name: "placeholder", type: "string", description: "Text when there is no range." },
    { name: "locale", type: "string", description: "Locale used to format dates and the calendar." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger and calendar scale." },
    { name: "time", type: "boolean", description: "Show hour sliders below the grid (0–23h, step 1h) — one for the start and one for the end; picked dates carry the hour." },
    { name: "trigger", type: "Element | ((state) => Element)", description: "Custom trigger element, or a builder receiving { open, label, isPlaceholder, value }. Default: a button with the calendar icon and formatted range. When passed, the default trigger props are ignored." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state; pair with onOpenChange." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the default trigger, merged with sp-datepicker-trigger." },
    { name: "style / …rest", type: "unknown", description: "Other props (style, disabled, id, aria-*, data-*) are forwarded to the default trigger button." },
  ],
  events: [
    { name: "onValueChange", type: "(range: DateRange) => void", description: "Called when the range is completed." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the popup opens or closes." },
  ],
};
