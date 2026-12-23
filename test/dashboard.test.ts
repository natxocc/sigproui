import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal } from "sigpro";
import {
  Dashboard,
  addDashboardWidget,
  appLinkWidget,
  compactDashboardWidgets,
  dashboardCollides,
  findDashboardSpot,
  kpiWidget,
  moveDashboardWidget,
  noteWidget,
  removeDashboardWidget,
  resolveDashboardLayout,
  updateDashboardWidget,
  type DashboardWidget,
} from "../src/apps/dashboard.ts";

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

const tile = (id: string, x: number, y: number, w = 2, h = 1): DashboardWidget => ({
  id,
  type: "note",
  x,
  y,
  w,
  h,
});

const click = (el: Element | null | undefined): void => {
  el?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
};

describe("Dashboard layout helpers", () => {
  test("dashboardCollides detects overlapping cells only", () => {
    expect(dashboardCollides(tile("a", 0, 0, 2), tile("b", 1, 0))).toBe(true);
    expect(dashboardCollides(tile("a", 0, 0, 2), tile("b", 2, 0))).toBe(false);
    expect(dashboardCollides(tile("a", 0, 0, 2, 2), tile("b", 0, 1))).toBe(true);
    expect(dashboardCollides(tile("a", 0, 0, 2), tile("b", 0, 1))).toBe(false);
  });

  test("compactDashboardWidgets pulls items up and keeps fixedId in place", () => {
    const list = [tile("a", 0, 0), tile("b", 0, 3), tile("c", 0, 6)];
    expect(compactDashboardWidgets(list).map((item) => item.y)).toEqual([0, 1, 2]);
    const fixed = compactDashboardWidgets(list, "b");
    expect(fixed.find((item) => item.id === "b")!.y).toBe(3);
    expect(fixed.find((item) => item.id === "a")!.y).toBe(0);
  });

  test("resolveDashboardLayout pushes covered widgets down and compacts", () => {
    const list = [tile("a", 0, 0), tile("b", 0, 0), tile("c", 0, 0)];
    const next = resolveDashboardLayout(list, "a", { x: 0, y: 0, w: 2, h: 2 });
    expect(next.find((item) => item.id === "a")).toMatchObject({ x: 0, y: 0, w: 2, h: 2 });
    expect(next.find((item) => item.id === "b")!.y).toBe(2);
    expect(next.find((item) => item.id === "c")!.y).toBe(3);
    // Original untouched.
    expect(list.map((item) => item.y)).toEqual([0, 0, 0]);
  });

  test("moveDashboardWidget clamps to the grid and keeps the columns valid", () => {
    const list = [tile("a", 0, 0, 3)];
    const next = moveDashboardWidget(list, "a", 11, 2, 12);
    expect(next[0]!.x).toBe(9);
    expect(next[0]!.y).toBe(2);
    expect(moveDashboardWidget(list, "missing", 0, 0)).toBe(list);
  });

  test("findDashboardSpot and addDashboardWidget fill the first gap", () => {
    const list = [tile("a", 0, 0)];
    expect(findDashboardSpot(list, 2, 1, 12)).toEqual({ x: 2, y: 0 });
    const next = addDashboardWidget(list, tile("b", 0, 0));
    expect(next.find((item) => item.id === "b")).toMatchObject({ x: 2, y: 0 });
    expect(list).toHaveLength(1);
  });

  test("removeDashboardWidget compacts and updateDashboardWidget patches one", () => {
    const list = [tile("a", 0, 0), tile("b", 0, 1), tile("c", 0, 2)];
    const next = removeDashboardWidget(list, "b");
    expect(next.map((item) => item.id)).toEqual(["a", "c"]);
    expect(next.find((item) => item.id === "c")!.y).toBe(1);
    expect(removeDashboardWidget(list, "missing")).toBe(list);
    const patched = updateDashboardWidget(list, "b", { title: "B", locked: true });
    expect(patched[1]).toMatchObject({ id: "b", title: "B", locked: true });
    expect(patched[0]).toBe(list[0]!);
  });
});

describe("Dashboard component", () => {
  test("renders widgets, toggles edit mode and adds/removes from the palette", async () => {
    const widgets = signal<DashboardWidget[]>([
      { id: "mail", type: "app-link", x: 0, y: 0, w: 3, h: 1, config: { label: "Mail", href: "#mail" } },
      { id: "users", type: "kpi", x: 0, y: 1, w: 3, h: 2, config: { label: "Users", value: "42" } },
    ]);
    const changes: DashboardWidget[][] = [];
    const root = Dashboard({
      widgets,
      onWidgetsChange: (next) => {
        changes.push(next);
        widgets(next);
      },
      catalog: [appLinkWidget(), kpiWidget(), noteWidget()],
    });
    document.body.appendChild(root);

    expect(root.querySelectorAll(".sp-dashboard-widget")).toHaveLength(2);
    expect(root.textContent).toContain("Mail");
    expect(root.textContent).toContain("42");

    // Edit mode.
    const editButton = Array.from(root.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Edit"),
    );
    click(editButton);
    await wait();
    expect(root.querySelector(".sp-dashboard-widget")?.getAttribute("data-editable")).toBe("true");
    expect(root.querySelector<HTMLElement>(".sp-dashboard-widget")?.style.gridColumn).toBe("1 / span 3");

    // Keyboard: arrows move the focused widget in edit mode.
    const header = root.querySelector<HTMLElement>(".sp-dashboard-widget-header")!;
    header.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    await wait();
    expect(widgets().find((widget) => widget.id === "mail")!.x).toBe(1);

    // Add from the palette.
    const addButton = Array.from(root.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Add widget"),
    );
    click(addButton);
    await wait();
    const catalogItems = Array.from(document.querySelectorAll(".sp-dashboard-catalog-item"));
    expect(catalogItems).toHaveLength(3);
    click(catalogItems[2]);
    await wait();
    expect(changes.at(-1)).toHaveLength(3);
    expect(root.querySelectorAll(".sp-dashboard-widget")).toHaveLength(3);

    // Existing widget content stays reactive after the layout changed.
    widgets(
      widgets().map((widget) =>
        widget.id === "mail"
          ? { ...widget, config: { ...widget.config, label: "Inbox" } }
          : widget,
      ),
    );
    await wait();
    expect(root.textContent).toContain("Inbox");

    // Remove through the widget menu.
    const actions = root.querySelector<HTMLButtonElement>(
      '.sp-dashboard-widget-actions button[aria-label="Widget actions"]',
    );
    click(actions);
    await wait();
    const remove = Array.from(document.querySelectorAll(".sp-menu-item")).find(
      (item) => item.textContent?.trim() === "Remove",
    );
    click(remove);
    await wait();
    expect(changes.at(-1)).toHaveLength(2);
    expect(root.querySelectorAll(".sp-dashboard-widget")).toHaveLength(2);

    root.remove();
  });

  test("shows the empty state and stays in sync with an uncontrolled array", async () => {
    const root = Dashboard({ widgets: [], catalog: [noteWidget()] });
    document.body.appendChild(root);
    expect(root.querySelector(".sp-dashboard-empty")?.textContent).toContain("No widgets yet");
    expect(root.querySelectorAll(".sp-dashboard-widget")).toHaveLength(0);
    root.remove();
  });
});
