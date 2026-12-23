import type { ComponentPage } from "../page.ts";

export const datePickerPage: ComponentPage = {
  id: "date-picker",
  title: "DatePicker",
  description:
    "Field that shows the date and opens the calendar. weekStartsOn chooses the first day of the week (0 = Sunday … 6 = Saturday).",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePicker } from "sigproui";

const date = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePicker({
    value: date,
    onValueChange: (d) => date(d),
    placeholder: "Choose a date…",
  }),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
]);`,
    },
    {
      id: "week-start",
      label: "Week start",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePicker } from "sigproui";

const date = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  div({ class: "flex flex-wrap items-center gap-2" }, [
    DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      placeholder: "Sunday first",
    }),
    DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      placeholder: "Monday first",
      weekStartsOn: 1,
    }),
  ]),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePicker } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  DatePicker({ size: "sm", placeholder: "Small" }),
  DatePicker({ placeholder: "Default" }),
  DatePicker({ size: "lg", placeholder: "Large" }),
]);`,
    },
    {
      id: "custom-trigger",
      label: "Custom trigger",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, DatePicker } from "sigproui";

const date = signal(null);

return DatePicker({
  value: date,
  onValueChange: (d) => date(d),
  trigger: ({ label, isPlaceholder }) =>
    Button(
      { variant: "outline" },
      () => (isPlaceholder() ? "Pick a date" : label()),
    ),
});`,
    },
    {
      id: "time",
      label: "With hours (time)",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { DatePicker } from "sigproui";

const date = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePicker({ value: date, onValueChange: (d) => date(d), time: true, placeholder: "Choose a date & hour…" }),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toLocaleString() : "none")),
]);`,
    },
    {
      id: "in-winbox",
      label: "Inside Winbox",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, DatePicker, Winbox } from "sigproui";

const open = signal(false);
const date = signal(null);

return div([
  Button({ onclick: () => open(true) }, "Open Winbox"),
  Winbox({
    open,
    onOpenChange: (v) => open(v),
    title: "Pick a date",
    defaultPosition: { x: 40, y: 80 },
    defaultSize: { width: 380, height: 280 },
  },
    DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      placeholder: "Choose a date…",
    }),
    p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
  ),
]);`,
    },
    {
      id: "in-dialog",
      label: "Inside Dialog",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, DatePicker, Dialog } from "sigproui";

const open = signal(false);
const date = signal(null);

return div([
  Button({ onclick: () => open(true) }, "Open Dialog"),
  Dialog(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Pick a date",
      footer: Button({ variant: "outline", onclick: () => open(false) }, "Close"),
    },
    div({ class: "flex flex-col gap-3 items-start" }, [
      DatePicker({
        value: date,
        onValueChange: (d) => date(d),
        placeholder: "Choose a date…",
      }),
      p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
    ]),
  ),
]);`,
    },
  ],
  props: [
    { name: "value", type: "Date | null | (() => …)", description: "Controlled date (reactive getter) or initial date." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "0", description: "First day of the week; 0 = Sunday." },
    { name: "placeholder", type: "string", description: "Text when there is no date." },
    { name: "locale", type: "string", description: "Locale used to format the date and calendar." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger and calendar scale." },
    { name: "time", type: "boolean", description: "Show an hour slider below the calendar (0–23h, step 1h); picked dates carry the hour and the trigger shows it." },
    { name: "trigger", type: "Element | ((state) => Element)", description: "Custom trigger element, or a builder receiving { open, label, isPlaceholder, value }. Default: a button with the calendar icon and formatted date. When passed, the default trigger props (class, style, size, rest) are ignored." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state; pair with onOpenChange (e.g. to close from a custom trigger or another field)." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the default trigger, merged with sp-datepicker-trigger." },
    { name: "style / …rest", type: "unknown", description: "Other props (style, disabled, id, aria-*, data-*) are forwarded to the default trigger button." },
  ],
  events: [
    { name: "onValueChange", type: "(date: Date) => void", description: "Called when a date is chosen." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the popup opens or closes." },
  ],
};
