import { normalizeHeaders } from "./tabular.ts";
import type { ImportData, ImportOptions } from "./tabular.ts";

/**
 * Dependency-free CSV parsing into a header list + row objects.
 *
 * Handles UTF-8 BOM, CRLF/LF/CR newlines, quoted fields with escaped quotes
 * and embedded delimiters/newlines, auto delimiter detection (comma, semicolon,
 * tab or pipe) and duplicate/empty header normalization.
 */

export type CsvOptions = Pick<ImportOptions, "delimiter" | "header" | "trim">;

const DELIMITERS = [",", ";", "\t", "|"] as const;

/** Detects the delimiter from the first non-empty line, ignoring quoted content. */
const detectDelimiter = (text: string): string => {
  const start = text.search(/\S/);
  if (start < 0) return ",";
  const counts = new Map<string, number>(DELIMITERS.map((d) => [d, 0]));
  let inQuotes = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i++;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }
    if (inQuotes) continue;
    if (ch === "\n" || ch === "\r") break;
    if (counts.has(ch)) counts.set(ch, counts.get(ch)! + 1);
  }
  let best = ",";
  let bestCount = 0;
  for (const delimiter of DELIMITERS) {
    const count = counts.get(delimiter)!;
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }
  return best;
};

const parseRows = (text: string, delimiter: string, trim: boolean): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let fieldQuoted = false;
  let inQuotes = false;
  let i = 0;

  const endField = (): void => {
    row.push(trim && !fieldQuoted ? field.trim() : field);
    field = "";
    fieldQuoted = false;
  };

  const endRow = (): void => {
    endField();
    // Skip blank lines but keep rows that explicitly contain empty cells.
    if (!(row.length === 1 && row[0] === "")) rows.push(row);
    row = [];
  };

  while (i < text.length) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }
    if (ch === '"' && (field === "" || (trim && field.trim() === ""))) {
      field = "";
      inQuotes = true;
      fieldQuoted = true;
      i++;
      continue;
    }
    if (fieldQuoted && trim && (ch === " " || ch === "\t")) {
      i++;
      continue;
    }
    if (ch === delimiter) {
      endField();
      i++;
      continue;
    }
    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRow();
      i++;
      continue;
    }
    field += ch;
    i++;
  }

  if (field !== "" || row.length > 0) endRow();
  return rows;
};

/**
 * Parse CSV text into `{ headers, data }`, where each data row is an object
 * keyed by its header.
 *
 * @example
 * parseCsv("name;age\nAna;30\nLeo;25");
 * // { headers: ["name", "age"], data: [{ name: "Ana", age: "30" }, …] }
 */
export function parseCsv(text: string, options: CsvOptions = {}): ImportData {
  const { delimiter, header = true, trim = true } = options;
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const separator = delimiter || detectDelimiter(clean);
  const rows = parseRows(clean, separator, trim);
  if (rows.length === 0) return { headers: [], data: [] };

  let headers: string[];
  let body: string[][];
  if (header) {
    headers = normalizeHeaders(rows[0]!);
    body = rows.slice(1);
  } else {
    const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
    headers = Array.from({ length: width }, (_, i) => `column${i + 1}`);
    body = rows;
  }

  const data = body.map((row) => {
    const record: Record<string, string> = {};
    headers.forEach((key, index) => {
      record[key] = row[index] ?? "";
    });
    return record;
  });

  return { headers, data };
}
