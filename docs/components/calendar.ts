import { signal } from "sigpro";
import { Calendar } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const date = signal<Date | null>(new Date());

const calendarProps = (v: Record<string, string>): Record<string, unknown> => ({
  value: date,
  onValueChange: (next: Date | null) => date(next),
  weekStartsOn: Number(v.weekStartsOn),
});

export const calendarPage: ComponentPage = {
  id: "calendar",
  title: "Calendar",
  description:
    "Monthly grid of days with single selection. Double arrows change the year.",
  playground: {
    options: [
      {
        id: "weekStartsOn",
        label: "First day",
        values: [
          { value: "1", label: "Monday" },
          { value: "0", label: "Sunday" },
          { value: "6", label: "Saturday" },
        ],
        hint: "0 = Sunday … 6 = Saturday.",
      },
    ],
    render: (v) => Calendar(calendarProps(v)),
    code: (v) =>
      `Calendar(${propsCode({ ...calendarProps(v), value: "date", onValueChange: "(d) => date(d)" })})`,
  },
  examples: [
    {
      title: "Selected date",
      code: `const date = signal(new Date());

Calendar({ value: date, onValueChange: (d) => date(d) })`,
      element: p(
        { class: "demo-state" },
        () =>
          `value = ${date() ? (date() as Date).toDateString() : "null"}`,
      ),
    },
  ],
  options: [
    {
      name: "value",
      type: "Date | DateRange | null | (() => …)",
      description: "Controlled or initial date (or range in CalendarRange).",
    },
    {
      name: "onValueChange",
      type: "(date) => void",
      description: "Called when a day is chosen.",
    },
    {
      name: "weekStartsOn",
      type: "0..6 | (() => …)",
      default: "1",
      description: "First day of the week; 0 = Sunday.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
