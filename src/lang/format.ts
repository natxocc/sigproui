import { locale as appLocale } from "./index.ts";

const format = (
  date: Date,
  locale: string | undefined,
  opts: Intl.DateTimeFormatOptions,
): string => new Intl.DateTimeFormat(locale ?? appLocale(), opts).format(date);

export const formatDate = (
  date: Date,
  locale?: string,
  withTime = false,
): string =>
  format(
    date,
    locale,
    withTime
      ? { dateStyle: "medium", timeStyle: "short" }
      : { dateStyle: "medium" },
  );

export const formatHour = (hour: number, locale?: string): string =>
  format(new Date(2000, 0, 1, hour), locale, {
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatDateTime = (
  date: Date,
  locale: string | undefined,
  opts: Intl.DateTimeFormatOptions,
): string => format(date, locale, opts);
