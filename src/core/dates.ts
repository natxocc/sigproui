/**
 * Formats a date as an ISO 8601 date string (`YYYY-MM-DD`) in the local
 * timezone. Unlike `Date#toISOString()`, this never shifts the calendar
 * date, so the result is always the same day the Date represents.
 */
export function toISO(d: Date): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const startOfDay = (d: Date): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const endOfDay = (d: Date): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

export const addDays = (d: Date, n: number): Date => {
  const x = startOfDay(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const addMonths = (d: Date, n: number): Date =>
  new Date(d.getFullYear(), d.getMonth() + n, 1);

export const addYears = (d: Date, n: number): Date =>
  new Date(d.getFullYear() + n, d.getMonth(), 1);

export const sameDay = (
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** First day of the week for `d`, given a 0 = Sunday … 6 = Saturday week start. */
export const startOfWeek = (d: Date, weekStartsOn: number): Date => {
  const day = startOfDay(d);
  return addDays(day, -((day.getDay() - weekStartsOn + 7) % 7));
};
