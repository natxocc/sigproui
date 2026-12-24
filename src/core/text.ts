/**
 * Case- and accent-insensitive matching key: "García" → "garcia".
 *
 * NFD decomposition strips combining marks, so accented and plain text compare
 * equal in both directions (typing "garcia" finds "García" and vice versa).
 * Note: "ñ" folds to "n" — usually what you want for name search.
 */
export const fold = (s: string): string =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Escape text for safe insertion into HTML/XML content and attributes. */
export const escapeHtml = (value: unknown): string =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
