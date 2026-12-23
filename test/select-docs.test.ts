import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { selectPage } from "../docs/components/select.ts";

describe("Select docs demo: item icons", () => {
  test("demo code evaluates and renders dots before labels", async () => {
    const { exposeTags } = await import("sigpro/tags");
    exposeTags(globalThis as any);
    const { Select } = await import("../src/components/select.ts");
    const demo = selectPage.demos?.find((d) => d.id === "icons")!;
    expect(demo).toBeTruthy();
    const fn = new Function("Select", `"use strict";\n${demo.code}`);
    const el = fn(Select) as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector(".sp-select-trigger") as HTMLElement;
    trigger.click();
    const dots = document.querySelectorAll(".sp-select-option .sp-select-option-icon > *");
    expect(dots.length).toBe(3);
    el.remove();
    document.body.innerHTML = "";
  });
});