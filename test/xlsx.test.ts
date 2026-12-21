import { describe, expect, test } from "bun:test";
import { deflateRawSync } from "node:zlib";
import { buildXlsx } from "../src/components/data-table-xls.ts";
import { parseImportFile } from "../src/components/import.ts";
import { parseXlsx } from "../src/core/xlsx.ts";

const enc = new TextEncoder();

const u16 = (value: number): Uint8Array => {
  const out = new Uint8Array(2);
  new DataView(out.buffer).setUint16(0, value, true);
  return out;
};

const u32 = (value: number): Uint8Array => {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, true);
  return out;
};

const concat = (parts: Uint8Array[]): Uint8Array => {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

/** Minimal ZIP builder for test fixtures (stored or deflated entries). */
const buildZip = (
  files: Record<string, string>,
  method: "store" | "deflate" = "deflate",
): Uint8Array => {
  const parts: Uint8Array[] = [];
  const entries: { name: Uint8Array; data: Uint8Array; raw: Uint8Array; offset: number }[] = [];
  let offset = 0;
  const push = (bytes: Uint8Array): void => {
    parts.push(bytes);
    offset += bytes.length;
  };

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = enc.encode(name);
    const raw = enc.encode(content);
    const data = method === "deflate" ? new Uint8Array(deflateRawSync(raw)) : raw;
    const methodId = method === "deflate" ? 8 : 0;
    entries.push({ name: nameBytes, data, raw, offset });
    push(u32(0x04034b50));
    push(u16(20));
    push(u16(0x0800));
    push(u16(methodId));
    push(u16(0));
    push(u16(0));
    push(u32(0));
    push(u32(data.length));
    push(u32(raw.length));
    push(u16(nameBytes.length));
    push(u16(0));
    push(nameBytes);
    push(data);
  }

  const cdStart = offset;
  for (const entry of entries) {
    const methodId = method === "deflate" ? 8 : 0;
    push(u32(0x02014b50));
    push(u16(20));
    push(u16(20));
    push(u16(0x0800));
    push(u16(methodId));
    push(u16(0));
    push(u16(0));
    push(u32(0));
    push(u32(entry.data.length));
    push(u32(entry.raw.length));
    push(u16(entry.name.length));
    push(u16(0));
    push(u16(0));
    push(u16(0));
    push(u16(0));
    push(u32(0));
    push(u32(entry.offset));
    push(entry.name);
  }
  const cdSize = offset - cdStart;

  push(u32(0x06054b50));
  push(u16(0));
  push(u16(0));
  push(u16(entries.length));
  push(u16(entries.length));
  push(u32(cdSize));
  push(u32(cdStart));
  push(u16(0));
  return concat(parts);
};

const workbookFiles = (): Record<string, string> => ({
  "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Hidden" sheetId="1" state="hidden" r:id="rId1"/>
    <sheet name="Empty" sheetId="2" r:id="rId2"/>
    <sheet name="People" sheetId="3" r:id="rId3"/>
    <sheet name="Other" sheetId="4" r:id="rId4"/>
  </sheets>
</workbook>`,
  "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet4.xml"/>
</Relationships>`,
  "xl/sharedStrings.xml": `<?xml version="1.0" encoding="UTF-8"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="8" uniqueCount="8">
  <si><t>Name</t></si>
  <si><t>Age</t></si>
  <si><r><t>An</t></r><r><rPr><b/></rPr><t>a</t></r></si>
  <si><t>Notes</t></si>
  <si><t>unused</t></si>
  <si/>
  <si><t>Leo</t></si>
  <si><t>Ignored</t></si>
</sst>`,
  "xl/styles.xml": `<?xml version="1.0" encoding="UTF-8"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm"/></numFmts>
  <cellStyleXfs count="1"><xf numFmtId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0"/>
    <xf numFmtId="14" applyNumberFormat="1"/>
    <xf numFmtId="22" applyNumberFormat="1"/>
    <xf numFmtId="164" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`,
  "xl/worksheets/sheet1.xml": `<worksheet><sheetData>
    <row r="1"><c r="A1" t="inlineStr"><is><t>Secret</t></is></c></row>
  </sheetData></worksheet>`,
  "xl/worksheets/sheet2.xml": `<worksheet><sheetData/></worksheet>`,
  "xl/worksheets/sheet3.xml": `<worksheet><sheetData>
    <row r="2">
      <c r="A2" t="s"><v>0</v></c>
      <c r="B2" t="s"><v>1</v></c>
      <c r="C2" t="inlineStr"><is><t>City</t></is></c>
    </row>
    <row r="3">
      <c r="A3" t="s"><v>2</v></c>
      <c r="B3"><v>30</v></c>
      <c r="C3" t="s"><v>3</v></c>
    </row>
    <row r="4">
      <c r="A4" t="e"><v>#N/A</v></c>
      <c r="B4" t="b"><v>1</v></c>
      <c r="C4" t="weird"><v>???</v></c>
    </row>
    <row r="5">
      <c r="A5" t="s"><v>6</v></c>
      <c r="B5" s="1"><v>45292</v></c>
      <c r="C5" t="str"><f>A1</f><v>formula text</v></c>
    </row>
    <row r="6">
      <c r="A6" t="inlineStr"><is><r><t>Rich</t></r><r><t>_x000D_Text</t></r></is></c>
      <c r="B6"><v>12.5</v></c>
    </row>
    <row r="7">
      <c r="B7" s="2"><v>45292.5</v></c>
      <c r="C7" s="3"><v>45292.25</v></c>
    </row>
  </sheetData></worksheet>`,
  "xl/worksheets/sheet4.xml": `<worksheet><sheetData>
    <row r="1"><c r="A1" t="inlineStr"><is><t>OtherHeader</t></is></c></row>
    <row r="2"><c r="A2"><v>99</v></c></row>
  </sheetData></worksheet>`,
});

describe("parseXlsx", () => {
  test("reads the first visible non-empty sheet and omits errors/unknown cells", async () => {
    const bytes = buildZip(workbookFiles(), "deflate");
    const parsed = await parseXlsx(bytes);
    expect(parsed).toEqual({
      headers: ["Name", "Age", "City"],
      data: [
        { Name: "Ana", Age: 30, City: "Notes" },
        { Name: "", Age: true, City: "" },
        { Name: "Leo", Age: "2024-01-01", City: "formula text" },
        { Name: "Rich\rText", Age: 12.5, City: "" },
        {
          Name: "",
          Age: "2024-01-01T12:00:00",
          City: "2024-01-01T06:00:00",
        },
      ],
      sheet: "People",
      sheets: ["Hidden", "Empty", "People", "Other"],
    });
  });

  test("selects sheets by name or index", async () => {
    const bytes = buildZip(workbookFiles());
    expect(await parseXlsx(bytes, { sheet: "Other" })).toEqual({
      headers: ["OtherHeader"],
      data: [{ OtherHeader: 99 }],
      sheet: "Other",
      sheets: ["Hidden", "Empty", "People", "Other"],
    });
    expect(await parseXlsx(bytes, { sheet: 0 })).toEqual({
      headers: ["Secret"],
      data: [],
      sheet: "Hidden",
      sheets: ["Hidden", "Empty", "People", "Other"],
    });
    await expect(parseXlsx(bytes, { sheet: "Missing" })).rejects.toThrow(
      "Sheet not found",
    );
  });

  test("reads stored ZIP entries and round-trips buildXlsx output", async () => {
    const bytes = buildXlsx({
      columns: [
        { key: "name", header: "Name" },
        { key: "age", header: "Age" },
        { key: "active", header: "Active" },
        { key: "born", header: "Born" },
      ],
      rows: [
        { name: "Ana", age: 30, active: true, born: new Date(Date.UTC(2000, 0, 1)) },
      ],
    });
    expect(await parseXlsx(bytes)).toEqual({
      headers: ["Name", "Age", "Active", "Born"],
      data: [{ Name: "Ana", Age: 30, Active: true, Born: "2000-01-01" }],
      sheet: "Sheet1",
      sheets: ["Sheet1"],
    });
  });

  test("parseImportFile dispatches CSV and XLSX and reports missing sheets", async () => {
    const csv = new File(["name,age\nAna,30"], "people.csv", {
      type: "text/csv",
    });
    expect(await parseImportFile(csv)).toEqual({
      headers: ["name", "age"],
      data: [{ name: "Ana", age: "30" }],
    });

    const xlsxBytes = buildZip(workbookFiles());
    const xlsx = new File(
      [xlsxBytes.buffer.slice(xlsxBytes.byteOffset, xlsxBytes.byteOffset + xlsxBytes.byteLength) as ArrayBuffer],
      "people.xlsx",
    );
    const parsed = await parseImportFile(xlsx);
    expect(parsed.sheet).toBe("People");
    expect(parsed.data).toHaveLength(5);

    await expect(
      parseImportFile(xlsx, { sheet: "Missing" }),
    ).rejects.toThrow('Sheet "Missing"');
    await expect(
      parseImportFile(new File(["x"], "legacy.xls")),
    ).rejects.toThrow("only CSV and XLSX");
  });
});
