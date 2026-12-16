/**
 * data-table-xls — dependency-free .xlsx writer for tabular data.
 *
 * Builds a real Excel workbook (Office Open XML, stored/uncompressed ZIP)
 * from rows of plain objects or arrays. Numbers stay numbers, booleans are
 * boolean cells, Dates become date-formatted cells; everything else is an
 * inline string. No external libraries, works in browser and Bun/Node.
 *
 * @example
 * import { downloadXlsx } from "sigproui";
 *
 * downloadXlsx("people.xlsx", {
 *   columns: [{ key: "name", header: "Name" }, { key: "age", header: "Age" }],
 *   rows: [{ name: "Ana", age: 30 }, { name: "Leo", age: 25 }],
 * });
 */

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/* ---- CRC32 (zip checksums) ------------------------------------------------ */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++)
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/* ---- minimal ZIP writer (store method, no compression) ------------------------ */

/**
 * @param {Array<{ name: string, data: Uint8Array }>} entries
 * @returns {Uint8Array} valid .zip bytes
 */
function zipStore(entries) {
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime =
    (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate =
    ((Math.max(0, now.getFullYear()) - 1980) << 9) |
    ((now.getMonth() + 1) << 5) |
    now.getDate();

  /** @type {number[]} */ const locals = [];
  /** @type {number[]} */ const centrals = [];
  const parts = [];
  let offset = 0;

  const push = (bytes) => {
    parts.push(bytes);
    offset += bytes.length;
  };
  const u16 = (v) => new Uint8Array([v & 0xff, (v >>> 8) & 0xff]);
  const u32 = (v) =>
    new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]);

  for (const entry of entries) {
    const name = enc.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);
    locals.push(offset);
    push(u32(0x04034b50)); // local file header signature
    push(u16(20)); // version needed
    push(u16(0x0800)); // flags: UTF-8 names
    push(u16(0)); // method: store
    push(u16(dosTime));
    push(u16(dosDate));
    push(u32(crc));
    push(u32(data.length)); // compressed size
    push(u32(data.length)); // uncompressed size
    push(u16(name.length));
    push(u16(0)); // extra length
    push(name);
    push(data);
  }

  const cdStart = offset;
  entries.forEach((entry, i) => {
    const name = enc.encode(entry.name);
    const data = entry.data;
    centrals.push(offset);
    push(u32(0x02014b50)); // central directory signature
    push(u16(20)); // version made by
    push(u16(20)); // version needed
    push(u16(0x0800)); // flags: UTF-8 names
    push(u16(0)); // method: store
    push(u16(dosTime));
    push(u16(dosDate));
    push(u32(crc32(data)));
    push(u32(data.length));
    push(u32(data.length));
    push(u16(name.length));
    push(u16(0)); // extra
    push(u16(0)); // comment
    push(u16(0)); // disk number
    push(u16(0)); // internal attrs
    push(u32(0)); // external attrs
    push(u32(locals[i])); // local header offset
    push(name);
  });
  const cdSize = offset - cdStart;

  push(u32(0x06054b50)); // end of central directory
  push(u16(0)); // disk number
  push(u16(0)); // cd start disk
  push(u16(entries.length)); // entries on this disk
  push(u16(entries.length)); // total entries
  push(u32(cdSize));
  push(u32(cdStart));
  push(u16(0)); // comment length

  let size = 0;
  for (const p of parts) size += p.length;
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/* ---- XML helpers ---------------------------------------------------------------- */

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** 0-based column index → spreadsheet letters (A, B, … Z, AA, …). */
const colName = (i) => {
  let s = "";
  let n = i + 1;
  while (n > 0) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

const sanitizeSheetName = (name) => {
  const clean = String(name || "")
    .replace(/[[\:*?/\\]/g, "_")
    .slice(0, 31)
    .trim();
  return clean || "Sheet1";
};

// Excel serial date epoch: 1899-12-30 (accounts for the 1900 leap bug).
const EPOCH_1900 = Date.UTC(1899, 11, 30);
const toSerial = (d) => (d.getTime() - EPOCH_1900) / 86400000;

/* ---- dynamic style registry ------------------------------------------------------ */

/** "#rgb"/"rrggbb"/"aarrggbb" → Excel ARGB "AARRGGBB", or null. */
const hexToArgb = (c) => {
  if (!c) return null;
  const s = String(c).trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{8}$/.test(s)) return s.toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(s)) return "FF" + s.toUpperCase();
  return null;
};

/** Semantic {background,color,bold,italic} → normalized ARGB parts or null. */
const normalizeStyle = (st) => {
  if (!st || typeof st !== "object") return null;
  const fill = hexToArgb(st.background);
  const color = hexToArgb(st.color);
  const bold = !!st.bold;
  const italic = !!st.italic;
  if (!fill && !color && !bold && !italic) return null;
  return { fill, color, bold, italic };
};

// Base styles.xml has fonts[2], fills[2] and cellXfs[3]; dynamic entries append after.
const dynFonts = [];
const dynFills = [];
const dynXfs = [];
const xfMap = new Map();

/** Register a semantic style and return its cellXfs index (or undefined). */
function styleIndex(st, numFmtId = 0) {
  const n = normalizeStyle(st);
  if (!n) return undefined;
  const key = `${numFmtId}|${n.fill}|${n.color}|${n.bold}|${n.italic}`;
  const known = xfMap.get(key);
  if (known !== undefined) return known;

  let fontXml = "<font>";
  if (n.bold) fontXml += "<b/>";
  if (n.italic) fontXml += "<i/>";
  if (n.color) fontXml += `<color rgb="${n.color}"/>`;
  fontXml += '<sz val="11"/><name val="Calibri"/></font>';
  const fontId = 2 + dynFonts.length;
  dynFonts.push(fontXml);

  let fillId = 0;
  if (n.fill) {
    fillId = 2 + dynFills.length;
    dynFills.push(
      `<fill><patternFill patternType="solid"><fgColor rgb="${n.fill}"/><bgColor indexed="64"/></patternFill></fill>`,
    );
  }

  const idx = 3 + dynXfs.length;
  dynXfs.push(
    `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="0" xfId="0"${n.fill ? ' applyFill="1"' : ""}${n.color || n.bold || n.italic ? ' applyFont="1"' : ""}/>`,
  );
  xfMap.set(key, idx);
  return idx;
}

/* ---- cell serialization ---------------------------------------------------------- */

/**
 * @param {unknown} v raw value
 * @param {string} ref cell reference (e.g. "B3")
 * @param {number} [s] cellXfs style index override
 * @returns {string} XML for the cell, or "" when empty and unstyled
 */
function cellXml(v, ref, s) {
  const sAttr = s === undefined ? "" : ` s="${s}"`;
  if (v == null || v === "") return s === undefined ? "" : `<c r="${ref}"${sAttr}/>`;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return `<c r="${ref}" t="inlineStr"${sAttr}><is><t>${esc(v)}</t></is></c>`;
    return `<c r="${ref}"${sAttr}><v>${v}</v></c>`;
  }
  if (typeof v === "boolean") return `<c r="${ref}" t="b"${sAttr}><v>${v ? 1 : 0}</v></c>`;
  if (v instanceof Date) {
    const serial = toSerial(v);
    if (Number.isFinite(serial)) return `<c r="${ref}" s="${s === undefined ? 2 : s}"><v>${serial}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"${sAttr}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
}

/* ---- public API -------------------------------------------------------------------- */

/**
 * Build a real .xlsx workbook from tabular data.
 *
 * @param {object} [opts]
 * @param {Array<string | { key?: string, header?: unknown, cellStyle?: (row: object, value: unknown) => { background?: string, color?: string, bold?: boolean, italic?: boolean } | undefined }>} [opts.columns]
 *   Column keys (and optional display headers). Inferred from the first row's
 *   own enumerable keys when omitted and rows are objects. `cellStyle` is a
 *   per-row semantic style hook; colors become real Excel fills/fonts.
 * @param {Array<object> | Array<Array<unknown>>} opts.rows data rows: objects
 *   keyed by column key, or raw value arrays.
 * @param {string} [opts.sheetName="Sheet1"] worksheet name (sanitized).
 * @returns {Uint8Array} .xlsx file bytes
 */
export function buildXlsx(opts = {}) {
  const enc = new TextEncoder();
  const rows = opts.rows ?? [];
  const sheetName = sanitizeSheetName(opts.sheetName);

  // Normalize columns: [{ key, header, cellStyle? }] or undefined.
  /** @type {Array<{ key: string, header: string, cellStyle?: Function }>} */
  let cols = (opts.columns ?? []).map((c) =>
    typeof c === "string"
      ? { key: c, header: c }
      : {
          key: c.key ?? "",
          header: c.header != null ? String(c.header) : (c.key ?? ""),
          cellStyle: c.cellStyle,
        },
  );
  const arrayRows = rows.length > 0 && Array.isArray(rows[0]);
  if (!cols.length && !arrayRows && rows.length > 0) {
    cols = Object.keys(/** @type {object} */ (rows[0])).map((k) => ({ key: k, header: k }));
  }

  // Header row (only when columns are known).
  /** @type {string[]} row XML fragments */
  const rowXml = [];
  if (cols.length) {
    rowXml.push(
      `<row r="1">${cols
        .map((c, i) => `<c r="${colName(i)}1" s="1" t="inlineStr"><is><t xml:space="preserve">${esc(c.header)}</t></is></c>`)
        .join("")}</row>`,
    );
  }

  // Data rows.
  rows.forEach((row, ri) => {
    const r = ri + 1 + (cols.length ? 1 : 0);
    let cells;
    if (Array.isArray(row)) {
      cells = row.map((v, ci) => cellXml(v, `${colName(ci)}${r}`));
    } else {
      cells = cols.map((c, ci) => {
        const v = /** @type {object} */ (row)?.[c.key];
        const s = c.cellStyle
          ? styleIndex(c.cellStyle(row, v), v instanceof Date ? 14 : 0)
          : undefined;
        return cellXml(v, `${colName(ci)}${r}`, s);
      });
    }
    rowXml.push(`<row r="${r}">${cells.join("")}</row>`);
  });

  // Column widths: heuristic from content length.
  const widths = cols.map(() => 0);
  if (cols.length) {
    cols.forEach((c, i) => {
      widths[i] = Math.max(widths[i], c.header.length);
    });
    for (const row of rows) {
      if (Array.isArray(row)) {
        row.forEach((v, ci) => {
          if (ci < widths.length) widths[ci] = Math.max(widths[ci], String(v ?? "").length);
        });
      } else {
        cols.forEach((c, i) => {
          widths[i] = Math.max(widths[i], String(/** @type {object} */ (row)?.[c.key] ?? "").length);
        });
      }
    }
  }
  const colsXml = cols.length
    ? `<cols>${widths
        .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(60, Math.max(8, w + 2))}" customWidth="1"/>`)
        .join("")}</cols>`
    : "";

  const sheetXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    "<sheetViews><sheetView workbookViewId=\"0\">" +
    (cols.length
      ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>'
      : "") +
    "</sheetView></sheetViews>" +
    colsXml +
    `<sheetData>${rowXml.join("")}</sheetData>` +
    "</worksheet>";

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<fonts count="${2 + dynFonts.length}"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>${dynFonts.join("")}</fonts>` +
    `<fills count="${2 + dynFills.length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${dynFills.join("")}</fills>` +
    "<borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders>" +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${3 + dynXfs.length}">` +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    dynXfs.join("") +
    "</cellXfs>" +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    "</styleSheet>";

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets><sheet name="${esc(sheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    "</workbook>";

  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    "</Relationships>";

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    "</Relationships>";

  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    "</Types>";

  return zipStore([
    { name: "[Content_Types].xml", data: enc.encode(contentTypes) },
    { name: "_rels/.rels", data: enc.encode(rootRels) },
    { name: "xl/workbook.xml", data: enc.encode(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", data: enc.encode(workbookRels) },
    { name: "xl/styles.xml", data: enc.encode(stylesXml) },
    { name: "xl/worksheets/sheet1.xml", data: enc.encode(sheetXml) },
  ]);
}

/**
 * Build an .xlsx file and trigger a browser download.
 *
 * @param {string} filename e.g. "data.xlsx"
 * @param {object} [opts] same options as {@link buildXlsx}
 */
export function downloadXlsx(filename, opts = {}) {
  const bytes = buildXlsx(opts);
  const blob = new Blob([bytes], { type: XLSX_MIME });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}