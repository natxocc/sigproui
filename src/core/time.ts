import { locale as appLocale } from "../lang/index.ts";

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

const getRtf = (locale: string): Intl.RelativeTimeFormat => {
  let f = rtfCache.get(locale);
  if (!f) {
    f = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    rtfCache.set(locale, f);
  }
  return f;
};

type Unit = "year" | "month" | "week" | "day" | "hour" | "minute" | "second";

const UNITS: [Unit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
  ["second", 1],
];

/**
 * Formats a date as human relative time ("5 minutes ago", "hace 5 minutos")
 * using the active SigProUI locale and `Intl.RelativeTimeFormat`.
 */
export function relativeTime(
  value: Date | string | number,
  now: Date | string | number = new Date(),
): string {
  const date = value instanceof Date ? value : new Date(value);
  const ref = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime()) || Number.isNaN(ref.getTime())) return "";
  const diffSec = Math.round((date.getTime() - ref.getTime()) / 1000);
  const abs = Math.abs(diffSec);
  for (const [unit, seconds] of UNITS) {
    if (abs >= seconds || unit === "second") {
      const amount = Math.round(diffSec / seconds);
      // normalize -0
      return getRtf(appLocale()).format(amount === 0 ? 0 : amount, unit);
    }
  }
  return getRtf(appLocale()).format(0, "second");
}
