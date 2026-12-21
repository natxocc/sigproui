/** Value types produced by tabular import parsers. CSV cells are always strings. */
export type ImportValue = string | number | boolean;

export type ImportRow = Record<string, ImportValue>;

/** Parsed tabular data: normalized header names, row objects and optional sheet metadata. */
export interface ImportData {
  headers: string[];
  data: ImportRow[];
  /** Selected sheet name (Excel only). */
  sheet?: string;
  /** Sheet names found in the workbook (Excel only). */
  sheets?: string[];
}

export interface ImportOptions {
  /** CSV field delimiter. Auto-detected when omitted. */
  delimiter?: string;
  /** Treat the first row as headers (default true). */
  header?: boolean;
  /** Trim whitespace around unquoted cells / string values (default true). */
  trim?: boolean;
  /** Excel sheet name or 0-based index. Defaults to the first visible non-empty sheet. */
  sheet?: string | number;
}

/** Empty header cells become `columnN`; duplicates get `_2`, `_3`… suffixes. */
export const normalizeHeaders = (raw: string[]): string[] => {
  const used = new Map<string, number>();
  return raw.map((value, index) => {
    const base = value || `column${index + 1}`;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    return count === 1 ? base : `${base}_${count}`;
  });
};
