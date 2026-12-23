import type { ComponentPage } from "./page.ts";

export const datesPage: ComponentPage = {
  id: "helpers-dates",
  title: "Dates",
  description:
    "Locale-aware date formatting and date math helpers. Formatting uses Intl.DateTimeFormat with the active locale() by default, and formatters are cached per locale + options.",
  demos: [
    {
      id: "formatting",
      label: "Formatting",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, formatDate, formatHour, formatWith, locale, toISO } from "sigproui";

const sample = new Date(2026, 11, 23, 14, 5);

return div({ class: "flex flex-col gap-3" }, [
  div({ class: "flex flex-wrap items-center gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => locale("en") }, "EN"),
    Button({ variant: "outline", size: "sm", onclick: () => locale("es") }, "ES"),
    Button({ variant: "outline", size: "sm", onclick: () => locale("ca") }, "CA"),
  ]),
  p({ class: "demo-desc" }, () => "locale = " + locale()),
  p(() => "formatDate: " + formatDate(sample)),
  p(() => "formatDate with time: " + formatDate(sample, undefined, true)),
  p(() => "formatHour(14): " + formatHour(14)),
  p(() => "formatWith: " + formatWith(sample, { weekday: "long", day: "numeric", month: "long", year: "numeric" })),
  p(() => "toISO: " + toISO(sample)),
]);`,
    },
    {
      id: "math",
      label: "Date math",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import {
//   addDays,
//   addMonths,
//   addYears,
//   endOfDay,
//   formatDate,
//   sameDay,
//   startOfDay,
//   startOfWeek,
//   toISO,
// } from "sigproui";

const sample = new Date(2026, 11, 23, 14, 5);

return div({ class: "flex flex-col gap-2" }, [
  p(() => "startOfDay: " + formatDate(startOfDay(sample), undefined, true)),
  p(() => "endOfDay: " + formatDate(endOfDay(sample), undefined, true)),
  p(() => "addDays(+7): " + toISO(addDays(sample, 7))),
  p(() => "addMonths(+1): " + toISO(addMonths(sample, 1))),
  p(() => "addYears(+1): " + toISO(addYears(sample, 1))),
  p(() => "startOfWeek (Mon): " + toISO(startOfWeek(sample, 1))),
  p(() => "startOfWeek (Sun): " + toISO(startOfWeek(sample, 0))),
  p(() => "sameDay: " + sameDay(sample, new Date(2026, 11, 23, 8))),
]);`,
    },
  ],
  props: [
    {
      name: "formatDate(date, locale?, withTime?)",
      type: "(date: Date, locale?: string, withTime?: boolean) => string",
      default: "withTime = false",
      description:
        "Formats with Intl dateStyle medium (e.g. \"23 dic 2026\"). withTime adds timeStyle short. Uses the active locale() when locale is omitted.",
    },
    {
      name: "formatWith(date, opts, locale?)",
      type: "(date: Date, opts: Intl.DateTimeFormatOptions, locale?: string) => string",
      description:
        "Formats with explicit Intl.DateTimeFormatOptions (weekday, month, day, hour…). Uses the active locale() when locale is omitted.",
    },
    {
      name: "formatHour(hour, locale?)",
      type: "(hour: number, locale?: string) => string",
      description:
        "Formats an hour (0–23) as a 2-digit hour and minutes (HH:mm).",
    },
    {
      name: "formatDateTime(date, locale, opts)",
      type: "(date: Date, locale: string | undefined, opts: Intl.DateTimeFormatOptions) => string",
      description:
        "Formats with explicit options and locale; equivalent to formatWith(date, opts, locale).",
    },
    {
      name: "dateFormatter(locale, opts)",
      type: "(locale: string, opts: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat",
      description:
        "Returns the cached Intl.DateTimeFormat instance for a locale + options pair.",
    },
    {
      name: "toISO(date)",
      type: "(date: Date) => string",
      description:
        "Formats as YYYY-MM-DD in the local timezone (never shifts the day like Date#toISOString()).",
    },
    {
      name: "startOfDay(date)",
      type: "(date: Date) => Date",
      description: "Returns a copy at 00:00:00.000 of the same local day.",
    },
    {
      name: "endOfDay(date)",
      type: "(date: Date) => Date",
      description: "Returns a copy at 23:59:59.999 of the same local day.",
    },
    {
      name: "addDays(date, n)",
      type: "(date: Date, n: number) => Date",
      description: "Adds n days from the start of the given day.",
    },
    {
      name: "addMonths(date, n)",
      type: "(date: Date, n: number) => Date",
      description: "Adds n months; returns the first day of the resulting month.",
    },
    {
      name: "addYears(date, n)",
      type: "(date: Date, n: number) => Date",
      description: "Adds n years; returns the first day of the resulting month.",
    },
    {
      name: "sameDay(a, b)",
      type: "(a: Date | null | undefined, b: Date | null | undefined) => boolean",
      description: "True when both dates fall on the same local day (false for nullish values).",
    },
    {
      name: "startOfWeek(date, weekStartsOn)",
      type: "(date: Date, weekStartsOn: number) => Date",
      description:
        "First day of the week for the given date. weekStartsOn: 0 = Sunday … 6 = Saturday.",
    },
  ],
};
