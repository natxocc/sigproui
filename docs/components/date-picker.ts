import { signal } from "sigpro";
import { DatePicker } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const date = signal<Date | null>(null);

const pickerProps = (v: Record<string, string>): Record<string, unknown> => ({
  value: date,
  onValueChange: (next: Date | null) => date(next),
  placeholder: v.placeholder === "empty" ? "Choose a date…" : undefined,
  weekStartsOn: Number(v.weekStartsOn),
});

export const datePickerPage: ComponentPage = {
  id: "date-picker",
  title: "DatePicker",
  description:
    "Field that shows the date and opens the calendar. weekStartsOn chooses the first day of the week (0 = Sunday … 6 = Saturday).",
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
      },
      {
        id: "placeholder",
        label: "Placeholder",
        values: [
          { value: "default", label: "Default" },
          { value: "empty", label: "Empty" },
        ],
      },
    ],
    render: (v) => div({ class: "flex flex-wrap items-center gap-2" }, [DatePicker(pickerProps(v))]),
    code: (v) =>
      `DatePicker(${propsCode({ ...pickerProps(v), value: "date", onValueChange: "(d) => date(d)" })})`,
  },
  examples: [
    {
      title: "Week starting on Monday",
      code: `DatePicker({ value: date, onValueChange: (d) => date(d), weekStartsOn: 1 })`,
      element: [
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
        p(
          { class: "demo-state" },
          () =>
            `value = ${date() ? (date() as Date).toDateString() : "null"}`,
        ),
      ],
    },
  ],
  options: [
    {
      name: "value",
      type: "Date | null | (() => …)",
      description: "Controlled date (reactive getter) or initial date.",
    },
    {
      name: "onValueChange",
      type: "(date: Date | null) => void",
      description: "Called when choosing or clearing the date.",
    },
    {
      name: "weekStartsOn",
      type: "0..6 | (() => …)",
      default: "1",
      description: "First day of the week; 0 = Sunday.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Text when there is no date.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables the field.",
    },
  ],
};
