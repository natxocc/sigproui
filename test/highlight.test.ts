import { describe, expect, test } from "bun:test";
import { highlightParts } from "../src/components/_highlight.ts";

describe("highlightParts", () => {
  test("matches case- and accent-insensitively against the original text", () => {
    expect(highlightParts("García", "garcia")).toEqual([
      { text: "García", match: true },
    ]);
  });

  test("returns unmatched text untouched when the query does not match", () => {
    expect(highlightParts("García", "perez")).toEqual([
      { text: "García", match: false },
    ]);
    expect(highlightParts("García", "   ")).toEqual([
      { text: "García", match: false },
    ]);
  });

  test("finds every non-overlapping match and keeps the gaps", () => {
    expect(highlightParts("Ana ana", "ANA")).toEqual([
      { text: "Ana", match: true },
      { text: " ", match: false },
      { text: "ana", match: true },
    ]);
  });

  test("keeps dangerous characters as plain text", () => {
    const label = "<img onerror=alert(1)>";
    const parts = highlightParts(label, "<img");
    expect(parts).toEqual([
      { text: "<img", match: true },
      { text: " onerror=alert(1)>", match: false },
    ]);
    expect(parts.map((p) => p.text).join("")).toBe(label);
  });

  test("handles combining marks and astral code points", () => {
    expect(highlightParts("e\u0301x", "ex")).toEqual([
      { text: "e\u0301x", match: true },
    ]);
    expect(highlightParts("a😀b", "😀")).toEqual([
      { text: "a", match: false },
      { text: "😀", match: true },
      { text: "b", match: false },
    ]);
  });
});
