import { normalizeHeaders } from "./tabular.ts";
import type { ImportData, ImportOptions, ImportValue } from "./tabular.ts";

/**
 * Dependency-free .xlsx reader producing `{ headers, data }`.
 *
 * Supports stored and deflated ZIP entries (via DecompressionStream), shared
 * and inline strings, rich text runs, numbers, booleans and date-formatted
 * cells. Error cells (`#DIV/0!`, `#N/A`…), unknown cell types and broken
 * values are omitted instead of being exported as garbage.
 */

export class MissingSheetError extends Error {
  constructor(readonly sheet: string | number) {
    super(`Sheet not found: ${String(sheet)}`);
    this.name = "MissingSheetError";
  }
}

/* ---- ZIP reader ---------------------------------------------------------------- */

interface ZipEntry {
  method: number;
  compressedSize: number;
  localOffset: number;
}

const EOCD_SIG = 0x06054b50;
const CENTRAL_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;

const inflateRaw = async (bytes: Uint8Array): Promise<Uint8Array> => {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DecompressionStream is not available in this environment.");
  }
  const copy = bytes.slice();
  const stream = new Blob([copy.buffer as ArrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
};

const readZip = async (
  bytes: Uint8Array,
): Promise<Map<string, ZipEntry>> => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const min = Math.max(0, bytes.byteLength - 22 - 0xffff);
  let eocd = -1;
  for (let i = bytes.byteLength - 22; i >= min; i--) {
    if (view.getUint32(i, true) !== EOCD_SIG) continue;
    const commentLength = view.getUint16(i + 20, true);
    if (i + 22 + commentLength === bytes.byteLength) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a ZIP archive.");

  const count = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  if (count === 0xffff || cdOffset === 0xffffffff) {
    throw new Error("ZIP64 archives are not supported.");
  }

  const decoder = new TextDecoder("utf-8");
  const entries = new Map<string, ZipEntry>();
  let offset = cdOffset;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > bytes.byteLength) break;
    if (view.getUint32(offset, true) !== CENTRAL_SIG) break;
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(
      bytes.subarray(offset + 46, offset + 46 + nameLength),
    );
    entries.set(name, { method, compressedSize, localOffset });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
};

const readZipEntry = async (
  bytes: Uint8Array,
  entries: Map<string, ZipEntry>,
  name: string,
): Promise<string | null> => {
  const entry = entries.get(name);
  if (!entry) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const header = entry.localOffset;
  if (header + 30 > bytes.byteLength) throw new Error("Invalid ZIP header.");
  if (view.getUint32(header, true) !== LOCAL_SIG) {
    throw new Error("Invalid ZIP local header.");
  }
  const nameLength = view.getUint16(header + 26, true);
  const extraLength = view.getUint16(header + 28, true);
  const start = header + 30 + nameLength + extraLength;
  const raw = bytes.subarray(start, start + entry.compressedSize);
  let data: Uint8Array;
  if (entry.method === 0) data = raw;
  else if (entry.method === 8) data = await inflateRaw(raw);
  else throw new Error("Unsupported ZIP compression method.");
  return new TextDecoder("utf-8").decode(data);
};

/* ---- XML helpers --------------------------------------------------------------- */

const decodeXml = (value: string): string =>
  value
    .replace(
      /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,
      (match, entity: string) => {
        const lower = entity.toLowerCase();
        if (lower === "amp") return "&";
        if (lower === "lt") return "<";
        if (lower === "gt") return ">";
        if (lower === "quot") return '"';
        if (lower === "apos") return "'";
        if (entity[0] === "#") {
          const code =
            entity[1] === "x" || entity[1] === "X"
              ? Number.parseInt(entity.slice(2), 16)
              : Number.parseInt(entity.slice(1), 10);
          if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
            return String.fromCodePoint(code);
          }
        }
        return match;
      },
    )
    // OOXML encodes some control characters as `_x000D_`; literals use `_x005F_`.
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_match, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );

const parseAttrs = (raw: string): Record<string, string> => {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    attrs[match[1]!] = decodeXml(match[3] ?? match[4] ?? "");
  }
  return attrs;
};

const extractText = (xml: string): string => {
  const clean = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
  let out = "";
  const re = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(clean))) out += decodeXml(match[1]!);
  return out;
};

const extractValue = (xml: string): string | undefined => {
  const match = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(xml);
  return match ? decodeXml(match[1]!) : undefined;
};

/* ---- workbook / shared strings / styles -------------------------------------- */

interface SheetInfo {
  name: string;
  rid: string;
  hidden: boolean;
}

const parseSheets = (xml: string): SheetInfo[] => {
  const sheets: SheetInfo[] = [];
  const re = /<sheet\b([^>]*?)\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml))) {
    const attrs = parseAttrs(match[1]!);
    if (!attrs.name) continue;
    const state = (attrs.state || "").toLowerCase();
    sheets.push({
      name: attrs.name,
      rid: attrs["r:id"] || attrs.id || "",
      hidden: state === "hidden" || state === "veryhidden",
    });
  }
  return sheets;
};

const parseRels = (xml: string): Map<string, string> => {
  const rels = new Map<string, string>();
  const re = /<Relationship\b([^>]*?)\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml))) {
    const attrs = parseAttrs(match[1]!);
    if (attrs.Id && attrs.Target) rels.set(attrs.Id, attrs.Target);
  }
  return rels;
};

const parseSharedStrings = (xml: string | null): string[] => {
  if (!xml) return [];
  const strings: string[] = [];
  const re = /<si\b([^>]*?)(?:\/>|>([\s\S]*?)<\/si>)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml))) {
    strings.push(extractText(match[2] ?? ""));
  }
  return strings;
};

type DateKind = "date" | "time" | "datetime";

interface FormatInfo {
  kind?: DateKind;
}

const classifyFormat = (id: number, code: string | undefined): FormatInfo => {
  if (id >= 14 && id <= 17) return { kind: "date" };
  if (id >= 18 && id <= 21) return { kind: "time" };
  if (id === 22) return { kind: "datetime" };
  if (id >= 45 && id <= 47) return { kind: "time" };
  if (!code) return {};
  const clean = code
    .replace(/\[(h+|m+|s+)\]/gi, "$1")
    .replace(/"[^"]*"/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\\./g, "");
  // Be conservative: require explicit day/year/hour/second tokens so plain
  // custom formats are not misread as dates.
  if (!/[ydhs]/i.test(clean)) return {};
  const hasDate = /[yd]/i.test(clean);
  const hasTime = /[hs]/i.test(clean);
  if (hasDate && hasTime) return { kind: "datetime" };
  if (hasDate) return { kind: "date" };
  return { kind: "time" };
};

const parseStyles = (xml: string | null): FormatInfo[] => {
  if (!xml) return [];
  const custom = new Map<number, string>();
  const numFmts = /<numFmts\b[^>]*>([\s\S]*?)<\/numFmts>/.exec(xml)?.[1] ?? "";
  const numFmtRe = /<numFmt\b([^>]*?)\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = numFmtRe.exec(numFmts))) {
    const attrs = parseAttrs(match[1]!);
    const id = Number(attrs.numFmtId);
    if (Number.isFinite(id) && attrs.formatCode) {
      custom.set(id, attrs.formatCode);
    }
  }

  const styles: FormatInfo[] = [];
  const cellXfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml)?.[1] ?? "";
  const xfRe = /<xf\b([^>]*?)\/?>/g;
  while ((match = xfRe.exec(cellXfs))) {
    const attrs = parseAttrs(match[1]!);
    const id = attrs.numFmtId !== undefined ? Number(attrs.numFmtId) : 0;
    const formatCode = Number.isFinite(id) ? custom.get(id) : undefined;
    styles.push(
      Number.isFinite(id)
        ? classifyFormat(id, formatCode)
        : {},
    );
  }
  return styles;
};

/* ---- worksheet cells ----------------------------------------------------------- */

const formatExcelDate = (
  serial: number,
  kind: DateKind,
  date1904: boolean,
): string | undefined => {
  if (!Number.isFinite(serial) || serial < 0) return undefined;
  const base = date1904
    ? Date.UTC(1904, 0, 1)
    : serial < 60
      ? Date.UTC(1899, 11, 31)
      : Date.UTC(1899, 11, 30);
  const seconds = Math.round(serial * 86400);
  const date = new Date(base + seconds * 1000);
  if (Number.isNaN(date.getTime())) return undefined;
  const iso = date.toISOString();
  if (kind === "date") return iso.slice(0, 10);
  if (kind === "time") return iso.slice(11, 19);
  return `${iso.slice(0, 10)}T${iso.slice(11, 19)}`;
};

const parseCellRef = (ref: string | undefined): number | null => {
  if (!ref) return null;
  const match = /^([A-Za-z]+)\d+$/.exec(ref);
  if (!match) return null;
  let column = 0;
  for (const ch of match[1]!.toUpperCase()) {
    column = column * 26 + (ch.charCodeAt(0) - 64);
  }
  return column - 1;
};

const readCellValue = (
  attrs: Record<string, string>,
  inner: string,
  ctx: {
    shared: string[];
    styles: FormatInfo[];
    date1904: boolean;
    trim: boolean;
  },
): ImportValue | undefined => {
  const type = attrs.t || "n";
  const cleanString = (value: string): string | undefined => {
    const out = ctx.trim ? value.trim() : value;
    return out === "" ? undefined : out;
  };

  if (type === "e") return undefined;
  if (type === "s") {
    const raw = extractValue(inner);
    if (raw === undefined) return undefined;
    const index = Number(raw.trim());
    if (!Number.isInteger(index) || index < 0) return undefined;
    const value = ctx.shared[index];
    return typeof value === "string" ? cleanString(value) : undefined;
  }
  if (type === "inlineStr") {
    return cleanString(extractText(inner));
  }
  if (type === "str") {
    const raw = extractValue(inner);
    return raw === undefined ? undefined : cleanString(raw);
  }
  if (type === "b") {
    const raw = extractValue(inner)?.trim();
    if (raw === "1" || raw === "true") return true;
    if (raw === "0" || raw === "false") return false;
    return undefined;
  }
  if (type === "d") {
    const raw = extractValue(inner);
    return raw === undefined ? undefined : cleanString(raw);
  }
  if (type === "n" || type === "") {
    const raw = extractValue(inner)?.trim();
    if (!raw) return undefined;
    const number = Number(raw);
    if (!Number.isFinite(number)) return undefined;
    const styleIndex =
      attrs.s !== undefined && attrs.s !== "" ? Number(attrs.s) : undefined;
    const style =
      styleIndex !== undefined && Number.isInteger(styleIndex)
        ? ctx.styles[styleIndex]
        : undefined;
    if (style?.kind) {
      const date = formatExcelDate(number, style.kind, ctx.date1904);
      return date === undefined ? undefined : date;
    }
    return number;
  }
  return undefined;
};

const parseSheetRows = (
  xml: string,
  ctx: {
    shared: string[];
    styles: FormatInfo[];
    date1904: boolean;
    trim: boolean;
  },
): Map<number, Map<number, ImportValue>> => {
  const rows = new Map<number, Map<number, ImportValue>>();
  const sheetData = /<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/.exec(xml)?.[1] ?? "";
  const rowRe = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
  let rowMatch: RegExpExecArray | null;
  let nextRow = 0;
  while ((rowMatch = rowRe.exec(sheetData))) {
    const rowAttrs = parseAttrs(rowMatch[1]!);
    const declaredRow = rowAttrs.r ? Number(rowAttrs.r) - 1 : NaN;
    const rowIndex =
      Number.isInteger(declaredRow) && declaredRow >= 0
        ? declaredRow
        : nextRow;
    nextRow = rowIndex + 1;

    const content = rowMatch[2] ?? "";
    const cells = new Map<number, ImportValue>();
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch: RegExpExecArray | null;
    let nextCol = 0;
    while ((cellMatch = cellRe.exec(content))) {
      const cellAttrs = parseAttrs(cellMatch[1]!);
      const declaredCol = parseCellRef(cellAttrs.r);
      const colIndex =
        declaredCol !== null && declaredCol >= 0 ? declaredCol : nextCol;
      nextCol = colIndex + 1;
      const value = readCellValue(cellAttrs, cellMatch[2] ?? "", ctx);
      if (value !== undefined) cells.set(colIndex, value);
    }
    if (cells.size > 0) rows.set(rowIndex, cells);
  }
  return rows;
};

/* ---- public API ---------------------------------------------------------------- */

const resolveTarget = (target: string): string => {
  let clean = target.replace(/\\/g, "/");
  if (clean.startsWith("/")) return clean.slice(1);
  if (clean.startsWith("xl/")) return clean;
  clean = `xl/${clean}`;
  const parts: string[] = [];
  for (const part of clean.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== "." && part !== "") parts.push(part);
  }
  return parts.join("/");
};

const gridToData = (
  rows: Map<number, Map<number, ImportValue>>,
  options: ImportOptions,
): Pick<ImportData, "headers" | "data"> => {
  const { header = true, trim = true } = options;
  if (rows.size === 0) return { headers: [], data: [] };

  const usedCols = new Set<number>();
  for (const cells of rows.values()) {
    for (const col of cells.keys()) usedCols.add(col);
  }
  const cols = [...usedCols].sort((a, b) => a - b);
  const rowIndexes = [...rows.keys()].sort((a, b) => a - b);

  const headerRow = header ? rows.get(rowIndexes[0]!) : undefined;
  const rawHeaders: string[] = header
    ? cols.map((col) => {
        const value = headerRow?.get(col);
        if (value === undefined) return "";
        const text = String(value);
        return trim ? text.trim() : text;
      })
    : cols.map(() => "");
  const headers = normalizeHeaders(rawHeaders);

  const bodyIndexes = header ? rowIndexes.slice(1) : rowIndexes;
  const data = bodyIndexes.map((rowIndex) => {
    const cells = rows.get(rowIndex)!;
    const record: Record<string, ImportValue> = {};
    headers.forEach((key, position) => {
      const value = cells.get(cols[position]!);
      record[key] = value ?? "";
    });
    return record;
  });

  return { headers, data };
};

/**
 * Parse an .xlsx workbook into `{ headers, data, sheet, sheets }`.
 * By default the first visible non-empty sheet is used; pass `options.sheet`
 * (name or 0-based index) to select another one.
 */
export async function parseXlsx(
  input: ArrayBuffer | Uint8Array,
  options: ImportOptions = {},
): Promise<ImportData> {
  const bytes =
    input instanceof Uint8Array ? input : new Uint8Array(input);
  const entries = await readZip(bytes);

  const workbookXml = await readZipEntry(bytes, entries, "xl/workbook.xml");
  if (!workbookXml) throw new Error("Missing xl/workbook.xml.");
  const sheetInfos = parseSheets(workbookXml);
  if (sheetInfos.length === 0) throw new Error("Workbook has no sheets.");

  const relsXml = await readZipEntry(
    bytes,
    entries,
    "xl/_rels/workbook.xml.rels",
  );
  const rels = relsXml ? parseRels(relsXml) : new Map<string, string>();

  const shared = parseSharedStrings(
    await readZipEntry(bytes, entries, "xl/sharedStrings.xml"),
  );
  const styles = parseStyles(
    await readZipEntry(bytes, entries, "xl/styles.xml"),
  );
  const date1904 = /\bdate1904\s*=\s*["'](?:1|true)["']/i.test(workbookXml);
  const ctx = {
    shared,
    styles,
    date1904,
    trim: options.trim ?? true,
  };

  let selected: SheetInfo | undefined;
  if (typeof options.sheet === "number") {
    selected = sheetInfos[options.sheet];
    if (!selected) throw new MissingSheetError(options.sheet);
  } else if (typeof options.sheet === "string") {
    selected = sheetInfos.find((sheet) => sheet.name === options.sheet);
    if (!selected) throw new MissingSheetError(options.sheet);
  }

  const sheetPath = (info: SheetInfo, index: number): string | null => {
    const target = info.rid ? rels.get(info.rid) : undefined;
    const primary = target ? resolveTarget(target) : "";
    if (primary && entries.has(primary)) return primary;
    const fallback = `xl/worksheets/sheet${index + 1}.xml`;
    return entries.has(fallback) ? fallback : null;
  };

  const loadRows = async (info: SheetInfo, index: number) => {
    const path = sheetPath(info, index);
    if (!path) return new Map<number, Map<number, ImportValue>>();
    const xml = await readZipEntry(bytes, entries, path);
    return xml ? parseSheetRows(xml, ctx) : new Map<number, Map<number, ImportValue>>();
  };

  let rows: Map<number, Map<number, ImportValue>> | undefined;
  if (selected) {
    rows = await loadRows(selected, sheetInfos.indexOf(selected));
  } else {
    const candidates = sheetInfos
      .map((info, index) => ({ info, index }))
      .filter(({ info }) => !info.hidden);
    const pool = candidates.length > 0
      ? candidates
      : sheetInfos.map((info, index) => ({ info, index }));
    for (const candidate of pool) {
      const parsed = await loadRows(candidate.info, candidate.index);
      if (parsed.size > 0) {
        selected = candidate.info;
        rows = parsed;
        break;
      }
    }
    if (!selected) {
      selected = pool[0]!.info;
      rows = new Map();
    }
  }

  return {
    ...gridToData(rows!, options),
    sheet: selected!.name,
    sheets: sheetInfos.map((sheet) => sheet.name),
  };
}
