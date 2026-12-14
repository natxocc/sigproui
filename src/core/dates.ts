/**
 * Formats a date as an ISO 8601 date string (`YYYY-MM-DD`) in the local
 * timezone. Unlike `Date#toISOString()`, this never shifts the calendar
 * date, so the result is always the same day the Date represents.
 */
export function toISO(d: Date): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
