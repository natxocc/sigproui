import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { Select } from "../src/components/select.ts";
import { Scheduler } from "../src/apps/scheduler.ts";

describe("Select item icon", () => {
  test("renders the icon before the option label", () => {
    const el = Select({
      items: [
        { value: "a", label: "Alpha", icon: "●" },
        { value: "b", label: "Beta" },
      ],
    }) as unknown as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector(".ig-select-trigger") as HTMLElement;
    trigger.click();
    const opts = document.querySelectorAll<HTMLElement>(".ig-select-option");
    expect(opts.length).toBe(2);
    expect(opts[0]!.querySelector(".ig-select-option-icon")?.textContent).toBe("●");
    expect(opts[0]!.querySelector(".ig-select-option-label")?.textContent).toBe("Alpha");
    expect(opts[1]!.querySelector(".ig-select-option-icon")).toBeNull();
    el.remove();
    document.body.innerHTML = "";
  });
});

describe("Scheduler calendar selects show color dots", () => {
  test("visible-calendars select renders a swatch per colored calendar", () => {
    const el = Scheduler({
      calendars: [
        { id: "work", name: "Work", color: "#ff0000" },
        { id: "private", name: "Private" },
      ],
    }) as unknown as HTMLElement;
    document.body.append(el);
    // Open the tools popover, then the visible-calendars Select inside it.
    const toolsBtn = el.querySelector<HTMLButtonElement>(".ig-scheduler-toolbar-end button[aria-label]")!;
    toolsBtn.click();
    const calTrigger = document.querySelector(".ig-select-trigger") as HTMLElement;
    calTrigger.click();
    const dots = document.querySelectorAll<HTMLElement>(".ig-select-option .ig-scheduler-manage-swatch");
    expect(dots.length).toBe(1);
    expect(dots[0]!.getAttribute("style")).toContain("#ff0000");
    el.remove();
    document.body.innerHTML = "";
  });
});