import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { Aura } from "../src/components/aura.ts";

describe("Aura variants", () => {
  test("flash variant adds ig-aura--flash", () => {
    const el = Aura({ variant: "flash" }, "content") as unknown as HTMLElement;
    expect(el.classList.contains("ig-aura")).toBe(true);
    expect(el.classList.contains("ig-aura--flash")).toBe(true);
  });

  test("other variants keep their classes", () => {
    const glow = Aura({ variant: "glow" }, "x") as unknown as HTMLElement;
    expect(glow.classList.contains("ig-aura--glow")).toBe(true);
    const dual = Aura({ variant: "dual" }, "x") as unknown as HTMLElement;
    expect(dual.classList.contains("ig-aura--dual")).toBe(true);
    const def = Aura("x") as unknown as HTMLElement;
    expect(def.classList.contains("ig-aura--flash")).toBe(false);
    expect(def.classList.contains("ig-aura")).toBe(true);
  });
});