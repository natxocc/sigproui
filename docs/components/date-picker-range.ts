import { signal } from "sigpro";
import { DatePickerRange } from "../../src/index.ts";
import type { DateRange } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const now = new Date();
const daysAgo = (n: number): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
const today = daysAgo(0);
const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
const range = signal<DateRange | null>({ from: daysAgo(3), to: today });

export const datePickerRangePage: ComponentPage = {
  id: "date-picker-range",
  title: "DatePickerRange",
  description:
    "Click the start date and then the end date; hovering previews the range. On narrow screens the presets move to a scrollable top row.",
  examples: [
    {
      title: "With presets",
      code: `const range = signal({ from: daysAgo(3), to: today });

DatePickerRange({
  value: range,
  onValueChange: (r) => range(r),
  presets: [
    { label: "Today", range: () => ({ from: today, to: today }) },
    { label: "Last 7 days", range: () => ({ from: daysAgo(6), to: today }) },
    { label: "This month", range: () => ({ from: monthStart, to: today }) },
  ],
})`,
      element: [
        div({ class: "flex flex-wrap items-center gap-2" }, [
          DatePickerRange({
            value: range,
            onValueChange: (r) => range(r),
            presets: [
              { label: "Today", range: () => ({ from: today, to: today }) },
              {
                label: "Last 7 days",
                range: () => ({ from: daysAgo(6), to: today }),
              },
              {
                label: "This month",
                range: () => ({ from: monthStart, to: today }),
              },
            ],
          }),
        ]),
        p({ class: "demo-state" }, () => {
          const r = range();
          if (!r?.from && !r?.to) return "range = null";
          if (!r?.from || !r?.to) {
            return `range = ${(r.from ?? r.to)!.toLocaleDateString()} → … (choose the end date)`;
          }
          return `range = ${r.from.toLocaleDateString()} → ${r.to.toLocaleDateString()}`;
        }),
      ],
    },
  ],
  options: [
    {
      name: "value",
      type: "DateRange | null | (() => …)",
      description: "Controlled range (reactive getter) or initial value.",
    },
    {
      name: "onValueChange",
      type: "(range: DateRange | null) => void",
      description: "Called when the range is completed or cleared.",
    },
    {
      name: "presets",
      type: "{ label: string; range: () => DateRange }[]",
      description: "Quick links next to the calendar.",
    },
    {
      name: "weekStartsOn",
      type: "0..6 | (() => …)",
      default: "1",
      description: "First day of the week.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Text when there is no range.",
    },
  ],
};
