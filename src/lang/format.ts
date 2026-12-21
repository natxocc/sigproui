import { locale as appLocale } from "./index.ts";

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Returns a cached Intl formatter for `locale` + `opts`. */
export function dateFormatter(
  locale: string,
  opts: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, opts);
    formatters.set(key, f);
  }
  return f;
}

/** Formats a date with explicit options, using the active locale by default. */
export const formatWith = (
  date: Date,
  opts: Intl.DateTimeFormatOptions,
  locale?: string,
): string => dateFormatter(locale ?? appLocale(), opts).format(date);

export const formatDate = (
  date: Date,
  locale?: string,
  withTime = false,
): string =>
  formatWith(
    date,
    withTime
      ? { dateStyle: "medium", timeStyle: "short" }
      : { dateStyle: "medium" },
    locale,
  );

export const formatHour = (hour: number, locale?: string): string =>
  formatWith(
    new Date(2000, 0, 1, hour),
    { hour: "2-digit", minute: "2-digit" },
    locale,
  );

export const formatDateTime = (
  date: Date,
  locale: string | undefined,
  opts: Intl.DateTimeFormatOptions,
): string => formatWith(date, opts, locale);
