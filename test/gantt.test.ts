import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { Gantt } from "../src/apps/gantt.ts";
import { Kanban, kanbanDependsOnCycle } from "../src/apps/kanban.ts";
import type { KanbanColumn } from "../src/apps/kanban-model.ts";

const columns = (): KanbanColumn[] => [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "a",
        title: "Alpha",
        startDate: "2026-01-05",
        dueDate: "2026-01-09",
        priority: "high",
        dependsOn: ["b"],
        checklist: { done: 1, total: 2 },
        assignees: [{ id: "u1", name: "Ana" }],
      },
      {
        id: "b",
        title: "Beta",
        startDate: "2026-01-01",
        dueDate: "2026-01-04",
        assignees: [{ id: "u2", name: "Sam" }],
      },
      { id: "u", title: "Unscheduled", assignees: [{ id: "u1", name: "Ana" }] },
    ],
  },
  { id: "done", title: "Done", cards: [] },
];

describe("Gantt", () => {
  test("renders grouped task rows, bars, unscheduled rows and dependency arrows", () => {
    const board = Gantt({ columns: columns(), scale: "day" }) as HTMLElement;
    expect(board.querySelectorAll(".ig-gantt-group-row").length).toBe(1);
    expect(board.querySelectorAll(".ig-gantt-task-row").length).toBe(3);
    expect(board.querySelectorAll(".ig-gantt-bar").length).toBe(2);
    expect(board.querySelectorAll(".ig-gantt-no-dates").length).toBe(1);
    expect(board.querySelectorAll(".ig-gantt-dep").length).toBe(1);
    expect(board.querySelectorAll(".ig-gantt-dep-arrow").length).toBe(1);
    const bar = board.querySelector('.ig-gantt-bar[data-card-id="a"]') as HTMLElement;
    expect(bar.getAttribute("data-priority")).toBe("high");
    expect(board.querySelector(".ig-gantt-today")).toBeNull();
  });

  test("shows a today marker when today is inside the visible range", () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const board = Gantt({
      columns: [
        {
          id: "todo",
          cards: [{ id: "t", title: "Today task", startDate: today, dueDate: today }],
        },
      ],
      scale: "day",
    }) as HTMLElement;
    expect(board.querySelector(".ig-gantt-today")).not.toBeNull();
  });

  test("supports grouping by assignee and priority", () => {
    const byAssignee = Gantt({
      columns: columns(),
      groupBy: "assignee",
    }) as HTMLElement;
    expect(byAssignee.querySelectorAll(".ig-gantt-group-row").length).toBe(2);
    expect(byAssignee.textContent).toContain("Ana");
    expect(byAssignee.textContent).toContain("Sam");

    const byPriority = Gantt({
      columns: columns(),
      groupBy: "priority",
    }) as HTMLElement;
    expect(byPriority.querySelectorAll(".ig-gantt-group-row").length).toBe(2);
  });

  test("moving and resizing bars patches startDate and dueDate", () => {
    const cols = signal<KanbanColumn[]>(columns());
    const board = Gantt({
      columns: () => cols(),
      onColumnsChange: (next) => cols(next),
      scale: "day",
      editable: true,
    }) as HTMLElement;
    document.body.appendChild(board);

    const bar = () =>
      board.querySelector('.ig-gantt-bar[data-card-id="a"]') as HTMLElement;
    const handle = bar().querySelector(".ig-gantt-handle-end") as HTMLElement;
    handle.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 100, button: 0 }),
    );
    document.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 140 }),
    );
    document.dispatchEvent(
      new MouseEvent("pointerup", { bubbles: true, clientX: 140 }),
    );
    const updated = cols()[0]!.cards!.find((card) => card.id === "a")!;
    const due = new Date(updated.dueDate as string);
    expect(due.getFullYear()).toBe(2026);
    expect(due.getMonth()).toBe(0);
    expect(due.getDate()).toBe(10);

    const moveBar = bar();
    moveBar.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 100, button: 0 }),
    );
    document.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 140 }),
    );
    document.dispatchEvent(
      new MouseEvent("pointerup", { bubbles: true, clientX: 140 }),
    );
    const moved = cols()[0]!.cards!.find((card) => card.id === "a")!;
    expect(new Date(moved.startDate as string).getDate()).toBe(6);
    expect(new Date(moved.dueDate as string).getDate()).toBe(11);
    board.remove();
  });

  test("keeps bars read-only when permissions forbid editing", () => {
    const cols = signal<KanbanColumn[]>(columns());
    const board = Gantt({
      columns: () => cols(),
      onColumnsChange: (next) => cols(next),
      scale: "day",
      permissions: { editCard: false },
    }) as HTMLElement;
    const bar = board.querySelector('.ig-gantt-bar[data-card-id="a"]') as HTMLElement;
    expect(bar.querySelector(".ig-gantt-handle")).toBeNull();
    bar.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 100, button: 0 }),
    );
    document.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 180 }),
    );
    document.dispatchEvent(
      new MouseEvent("pointerup", { bubbles: true, clientX: 180 }),
    );
    const card = cols()[0]!.cards!.find((entry) => entry.id === "a")!;
    expect(new Date(card.dueDate as string).getDate()).toBe(9);
  });

  test("detects dependency cycles", () => {
    const cards = [
      { id: "a", dependsOn: ["b"] },
      { id: "b", dependsOn: ["c"] },
      { id: "c" },
    ];
    expect(kanbanDependsOnCycle(cards, "c", "a")).toBe(true);
    expect(kanbanDependsOnCycle(cards, "a", "c")).toBe(false);
    expect(kanbanDependsOnCycle(cards, "a", "a")).toBe(true);
  });

  test("Kanban switches between board and Gantt views", () => {
    const view = signal<"board" | "gantt">("board");
    const board = Kanban({
      columns: columns(),
      draggable: true,
      editable: true,
      view,
      onViewChange: (next) => view(next),
    }) as HTMLElement;
    document.body.appendChild(board);
    expect(board.querySelector(".ig-gantt")).not.toBeNull();
    expect((board.querySelector(".ig-kanban-board-view") as HTMLElement).hidden).toBe(false);
    expect((board.querySelector(".ig-kanban-gantt-view") as HTMLElement).hidden).toBe(true);

    const select = board.querySelector(".ig-kanban-view-select") as HTMLElement;
    const trigger = select.querySelector(".ig-select-trigger") as HTMLElement;
    trigger.click();
    const menu = document.getElementById(trigger.getAttribute("aria-controls")!);
    (menu!.querySelector('.ig-select-option[data-value="gantt"]') as HTMLElement).click();
    expect(view()).toBe("gantt");
    expect((board.querySelector(".ig-kanban-board-view") as HTMLElement).hidden).toBe(true);
    expect((board.querySelector(".ig-kanban-gantt-view") as HTMLElement).hidden).toBe(false);
    board.remove();
  });
});
