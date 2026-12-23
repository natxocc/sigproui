import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { Scheduler } from "../src/apps/scheduler.ts";

const events: any[] = [
  { id: "e1", title: "Kickoff", start: new Date(2026, 11, 23), end: new Date(2026, 11, 24) },
];

describe("Scheduler view ToggleGroup", () => {
  test("toolbar renders a joined toggle group for views", () => {
    const el = Scheduler({ events }) as unknown as HTMLElement;
    const group = el.querySelector(".sp-scheduler-toolbar-end .sp-toggle-group");
    expect(group).toBeTruthy();
    const pressed = group!.querySelectorAll('[aria-pressed="true"]');
    expect(pressed.length).toBe(1);
    expect((pressed[0] as HTMLElement).dataset.value).toBe("month");
    const values = Array.from(group!.querySelectorAll("[data-value]")).map((b) => (b as HTMLElement).dataset.value);
    expect(values).toEqual(["month", "week", "day", "year", "agenda"]);
  });

  test("clicking a view switches and clicking the active one keeps it", () => {
    const el = Scheduler({ events }) as unknown as HTMLElement;
    const group = el.querySelector(".sp-scheduler-toolbar-end .sp-toggle-group")!;
    const weekBtn = group.querySelector('[data-value="week"]') as HTMLButtonElement;
    weekBtn.click();
    let pressed = group.querySelectorAll('[aria-pressed="true"]');
    expect(pressed.length).toBe(1);
    expect((pressed[0] as HTMLElement).dataset.value).toBe("week");
    // Clicking the active view would deselect in a plain ToggleGroup — the guard keeps it pinned.
    weekBtn.click();
    pressed = group.querySelectorAll('[aria-pressed="true"]');
    expect(pressed.length).toBe(1);
    expect((pressed[0] as HTMLElement).dataset.value).toBe("week");
  });
});