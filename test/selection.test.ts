import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { createSelection } from "../src/components/_selection.ts";

describe("createSelection", () => {
  test("single toggle selects and deselects, emitting an empty string on deselect", () => {
    const changes: string[] = [];
    const sel = createSelection({
      multiple: false,
      onValueChange: (v) => changes.push(v as string),
    });
    sel.toggle("a");
    expect(sel.isSelected("a")).toBe(true);
    sel.toggle("a");
    expect(sel.isSelected("a")).toBe(false);
    expect(changes).toEqual(["a", ""]);
  });

  test("multiple toggle adds and removes values", () => {
    const changes: (string | string[])[] = [];
    const sel = createSelection({
      multiple: true,
      onValueChange: (v) => changes.push(v),
    });
    sel.toggle("a");
    sel.toggle("b");
    sel.toggle("a");
    expect(sel.currentArray()).toEqual(["b"]);
    expect(changes).toEqual([["a"], ["a", "b"], ["b"]]);
  });

  test("controlled single selection reads the getter and allows deselecting", () => {
    const value = signal<string | null>("a");
    const sel = createSelection({
      multiple: false,
      value: () => value(),
      onValueChange: (v) => value((v as string) || null),
    });
    expect(sel.isSelected("a")).toBe(true);
    sel.toggle("a");
    expect(value()).toBeNull();
    expect(sel.isSelected("a")).toBe(false);
  });
});
