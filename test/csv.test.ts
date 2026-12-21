import { describe, expect, test } from "bun:test";
import { parseCsv } from "../src/core/csv.ts";

describe("parseCsv", () => {
  test("parses headers and rows", () => {
    expect(parseCsv("name,age\nAna,30\nLeo,25")).toEqual({
      headers: ["name", "age"],
      data: [
        { name: "Ana", age: "30" },
        { name: "Leo", age: "25" },
      ],
    });
  });

  test("handles BOM, CRLF, blank lines and trailing newlines", () => {
    expect(parseCsv("\uFEFFname,age\r\n\r\nAna,30\r\nLeo,25\r\n")).toEqual({
      headers: ["name", "age"],
      data: [
        { name: "Ana", age: "30" },
        { name: "Leo", age: "25" },
      ],
    });
  });

  test("supports quoted fields with delimiters, quotes and newlines", () => {
    const csv = 'name,note\n"Ana","Hello, ""world"""\nLeo,"line 1\nline 2"';
    expect(parseCsv(csv)).toEqual({
      headers: ["name", "note"],
      data: [
        { name: "Ana", note: 'Hello, "world"' },
        { name: "Leo", note: "line 1\nline 2" },
      ],
    });
  });

  test("auto-detects semicolon, tab and pipe delimiters", () => {
    expect(parseCsv("name;age\nAna;30")).toEqual({
      headers: ["name", "age"],
      data: [{ name: "Ana", age: "30" }],
    });
    expect(parseCsv("name\tage\nAna\t30")).toEqual({
      headers: ["name", "age"],
      data: [{ name: "Ana", age: "30" }],
    });
    expect(parseCsv("name|age\nAna|30")).toEqual({
      headers: ["name", "age"],
      data: [{ name: "Ana", age: "30" }],
    });
  });

  test("respects an explicit delimiter", () => {
    expect(parseCsv("name;age\nAna;30", { delimiter: ";" })).toEqual({
      headers: ["name", "age"],
      data: [{ name: "Ana", age: "30" }],
    });
  });

  test("normalizes empty and duplicate headers and fills missing cells", () => {
    const csv = "name,,name\nAna,1,2\nLeo";
    expect(parseCsv(csv)).toEqual({
      headers: ["name", "column2", "name_2"],
      data: [
        { name: "Ana", column2: "1", name_2: "2" },
        { name: "Leo", column2: "", name_2: "" },
      ],
    });
  });

  test("generates column names when header is false", () => {
    expect(parseCsv("Ana,30\nLeo,25", { header: false })).toEqual({
      headers: ["column1", "column2"],
      data: [
        { column1: "Ana", column2: "30" },
        { column1: "Leo", column2: "25" },
      ],
    });
  });

  test("trims unquoted cells but keeps quoted spacing when trim is true", () => {
    const csv = ' name , note \n Ana , "  spaced  " ';
    expect(parseCsv(csv)).toEqual({
      headers: ["name", "note"],
      data: [{ name: "Ana", note: "  spaced  " }],
    });
    expect(parseCsv(" name , note \n Ana ,  hi  ", { trim: false })).toEqual({
      headers: [" name ", " note "],
      data: [{ " name ": " Ana ", " note ": "  hi  " }],
    });
  });

  test("returns empty headers and data for an empty file", () => {
    expect(parseCsv("")).toEqual({ headers: [], data: [] });
  });
});
