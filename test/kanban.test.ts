import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import {
  Kanban,
  addKanbanActivity,
  addKanbanCard,
  diffKanbanBoards,
  duplicateKanbanCard,
  kanbanAttachmentsCount,
  kanbanBoardsEqual,
  kanbanChecklistStats,
  kanbanCommentsCount,
  kanbanUserName,
  moveKanbanCard,
  removeKanbanCard,
  sortKanbanCards,
  updateKanbanCard,
  type KanbanColumn,
} from "../src/apps/kanban.ts";

const baseColumns = (): KanbanColumn[] => [
  { id: "todo", title: "To do", cards: [{ id: "a", title: "A" }, { id: "b", title: "B" }] },
  { id: "done", title: "Done", cards: [{ id: "c", title: "C" }] },
];

describe("Kanban card helpers", () => {
  test("addKanbanCard appends and respects index", () => {
    const cols = baseColumns();
    const appended = addKanbanCard(cols, "todo", { id: "d", title: "D" });
    expect(appended[0]!.cards!.map((c) => c.id)).toEqual(["a", "b", "d"]);
    expect(cols[0]!.cards!.map((c) => c.id)).toEqual(["a", "b"]);
    const inserted = addKanbanCard(cols, "todo", { id: "x", title: "X" }, 1);
    expect(inserted[0]!.cards!.map((c) => c.id)).toEqual(["a", "x", "b"]);
    expect(addKanbanCard(cols, "missing", { id: "z", title: "Z" })).toBe(cols);
  });

  test("updateKanbanCard patches only the matching card", () => {
    const cols = baseColumns();
    const next = updateKanbanCard(cols, "b", { title: "B2", priority: "high" });
    expect(next[0]!.cards![1]).toMatchObject({ id: "b", title: "B2", priority: "high" });
    expect(next[0]!.cards![0]).toBe(cols[0]!.cards![0]);
    expect(next[1]).toBe(cols[1]);
    expect(updateKanbanCard(cols, "missing", { title: "no" })).toBe(cols);
  });

  test("removeKanbanCard removes the card across columns", () => {
    const cols = baseColumns();
    const next = removeKanbanCard(cols, "c");
    expect(next[1]!.cards).toEqual([]);
    expect(cols[1]!.cards!.map((c) => c.id)).toEqual(["c"]);
    expect(removeKanbanCard(cols, "missing")).toBe(cols);
  });

  test("moveKanbanCard still moves a card between columns", () => {
    const cols = baseColumns();
    const next = moveKanbanCard(cols, { fromId: "a", toColumnId: "done", toIndex: 0 });
    expect(next[0]!.cards!.map((c) => c.id)).toEqual(["b"]);
    expect(next[1]!.cards!.map((c) => c.id)).toEqual(["a", "c"]);
  });

  test("dropping a card on a column body clears its dragging state", () => {
    const cols = signal<KanbanColumn[]>(baseColumns());
    const board = Kanban({
      columns: cols,
      draggable: true,
      onMove: (move) => cols(moveKanbanCard(cols(), move)),
    }) as HTMLElement;
    document.body.appendChild(board);

    const card = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    card.dispatchEvent(new Event("dragstart"));
    expect(card.classList.contains("is-dragging")).toBe(true);

    // Drop on the body of the target column (not on another card). The board
    // re-renders before the browser's dragend fires, so the drop itself must
    // clear the dragging state.
    const body = board.querySelector('[data-kanban-column-id="done"]') as HTMLElement;
    body.dispatchEvent(new Event("drop"));

    const moved = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    expect(moved.classList.contains("is-dragging")).toBe(false);
    board.remove();
  });

  test("attachment/comment counts accept numbers or full lists", () => {
    expect(kanbanAttachmentsCount({ id: "a" })).toBe(0);
    expect(kanbanAttachmentsCount({ id: "a", attachments: 3 })).toBe(3);
    expect(
      kanbanAttachmentsCount({
        id: "a",
        attachments: [{ name: "one.pdf" }, { name: "two.pdf" }],
      }),
    ).toBe(2);
    expect(kanbanCommentsCount({ id: "a" })).toBe(0);
    expect(kanbanCommentsCount({ id: "a", comments: 4 })).toBe(4);
    expect(
      kanbanCommentsCount({
        id: "a",
        comments: [{ text: "one" }, { text: "two" }, { text: "three" }],
      }),
    ).toBe(3);
  });

  test("kanbanChecklistStats handles lists, summaries and empties", () => {
    expect(kanbanChecklistStats(undefined)).toBeNull();
    expect(kanbanChecklistStats([])).toBeNull();
    expect(kanbanChecklistStats({ done: 0, total: 0 })).toBeNull();
    expect(
      kanbanChecklistStats([
        { label: "one", done: true },
        { label: "two" },
      ]),
    ).toEqual({ done: 1, total: 2 });
    expect(kanbanChecklistStats({ done: 2, total: 5 })).toEqual({ done: 2, total: 5 });
  });

  test("duplicateKanbanCard inserts a copy right after the original", () => {
    const cols = baseColumns();
    const next = duplicateKanbanCard(cols, "a", "a-copy");
    expect(next[0]!.cards!.map((c) => c.id)).toEqual(["a", "a-copy", "b"]);
    expect(next[0]!.cards![1]).toMatchObject({ id: "a-copy", title: "A" });
    expect(cols[0]!.cards!.map((c) => c.id)).toEqual(["a", "b"]);
    expect(duplicateKanbanCard(cols, "missing")).toBe(cols);
  });

  test("sortKanbanCards orders by priority, due date and title", () => {
    const cols: KanbanColumn[] = [
      {
        id: "todo",
        cards: [
          { id: "a", title: "Beta", priority: "low" },
          { id: "b", title: "Alpha", priority: "urgent", dueDate: "2026-01-02" },
          { id: "c", title: "Gamma", priority: "high", dueDate: "2026-01-01" },
        ],
      },
    ];
    expect(sortKanbanCards(cols, "priority")[0]!.cards!.map((c) => c.id)).toEqual([
      "b",
      "c",
      "a",
    ]);
    expect(sortKanbanCards(cols, "due")[0]!.cards!.map((c) => c.id)).toEqual([
      "c",
      "b",
      "a",
    ]);
    expect(sortKanbanCards(cols, "title")[0]!.cards!.map((c) => c.id)).toEqual([
      "b",
      "a",
      "c",
    ]);
    expect(sortKanbanCards(cols, "manual")).toBe(cols);
  });

  test("moveKanbanCard and addKanbanActivity record card activity", () => {
    const moved = moveKanbanCard(
      baseColumns(),
      { fromId: "a", toColumnId: "done", toIndex: 0 },
      "Moved to Done",
    );
    const card = moved[1]!.cards!.find((c) => c.id === "a")!;
    expect(card.activity).toHaveLength(1);
    expect(card.activity![0]!.text).toBe("Moved to Done");
    const withEntry = addKanbanActivity(baseColumns(), "c", "Priority changed");
    expect(withEntry[1]!.cards![0]!.activity!.map((e) => e.text)).toEqual([
      "Priority changed",
    ]);
    expect(addKanbanActivity(baseColumns(), "missing", "x")).toBeInstanceOf(Array);
  });

  test("built-in editor opens from a card click and updates the card", () => {
    const pickSelect = (root: Element, value: string): void => {
      const trigger = root.querySelector(".ig-select-trigger") as HTMLElement;
      trigger.click();
      const menu = document.getElementById(trigger.getAttribute("aria-controls")!);
      (menu!.querySelector(`.ig-select-option[data-value="${value}"]`) as HTMLElement).click();
    };
    const cols = signal<KanbanColumn[]>(baseColumns());
    const board = Kanban({
      columns: cols,
      editable: true,
      onColumnsChange: (next) => cols(next),
    }) as HTMLElement;
    document.body.appendChild(board);

    const card = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    card.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const titleInput = document.querySelector(
      ".ig-kanban-detail-title-input",
    ) as HTMLInputElement | null;
    expect(titleInput).not.toBeNull();
    titleInput!.value = "A2";
    titleInput!.dispatchEvent(new Event("change", { bubbles: true }));
    expect(cols()[0]!.cards![0]!.title).toBe("A2");

    const typeSelect = document.querySelector(".ig-kanban-detail-type") as Element;
    pickSelect(typeSelect, "bug");
    expect(cols()[0]!.cards![0]!.type).toBe("bug");

    const estimateInput = document.querySelector(
      ".ig-kanban-detail-field-input[type='number']",
    ) as HTMLInputElement;
    estimateInput.value = "5";
    estimateInput.dispatchEvent(new Event("change", { bubbles: true }));
    expect(cols()[0]!.cards![0]!.estimate).toBe(5);
    expect(document.querySelectorAll(".ig-kanban-detail-datepicker").length).toBe(2);
    expect(document.querySelectorAll("input[type='date']").length).toBe(0);

    const depSelect = document.querySelector(
      ".ig-kanban-detail-dependency-select",
    ) as HTMLElement;
    const depTrigger = depSelect.querySelector(".ig-select-trigger") as HTMLElement;
    depTrigger.click();
    const depMenu = document.getElementById(depTrigger.getAttribute("aria-controls")!);
    (depMenu!.querySelector('.ig-select-option[data-value="c"]') as HTMLElement).click();
    expect(cols()[0]!.cards![0]!.dependsOn).toEqual(["c"]);
    board.remove();
  });

  test("plain columns array moves cards and supports undo/redo", () => {
    const board = Kanban({
      columns: baseColumns(),
      draggable: true,
      undoable: true,
    }) as HTMLElement;
    document.body.appendChild(board);

    const card = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    card.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }),
    );
    let columns = Array.from(board.querySelectorAll(".ig-kanban-col"));
    expect(
      columns[1]!.querySelector('[data-kanban-card-id="a"]'),
    ).not.toBeNull();

    const undo = board.querySelector(".ig-kanban-undo") as HTMLButtonElement;
    undo.click();
    columns = Array.from(board.querySelectorAll(".ig-kanban-col"));
    expect(
      columns[0]!.querySelector('[data-kanban-card-id="a"]'),
    ).not.toBeNull();

    const redo = board.querySelector(".ig-kanban-redo") as HTMLButtonElement;
    redo.click();
    columns = Array.from(board.querySelectorAll(".ig-kanban-col"));
    expect(
      columns[1]!.querySelector('[data-kanban-card-id="a"]'),
    ).not.toBeNull();
    board.remove();
  });

  test("selection bulk-moves cards between columns", () => {
    const cols = signal<KanbanColumn[]>(baseColumns());
    const board = Kanban({
      columns: cols,
      editable: true,
      selectable: true,
      onColumnsChange: (next) => cols(next),
    }) as HTMLElement;
    document.body.appendChild(board);

    const selectA = board.querySelector(
      '[data-kanban-card-id="a"] .ig-kanban-card-select input',
    ) as HTMLInputElement;
    selectA.checked = true;
    selectA.dispatchEvent(new Event("change", { bubbles: true }));
    const bar = board.querySelector(".ig-kanban-selection-bar") as HTMLElement;
    expect(bar).not.toBeNull();
    const target = bar.querySelector(".ig-kanban-bulk-target") as HTMLElement;
    const trigger = target.querySelector(".ig-select-trigger") as HTMLElement;
    trigger.click();
    const menu = document.getElementById(trigger.getAttribute("aria-controls")!);
    (menu!.querySelector('.ig-select-option[data-value="done"]') as HTMLElement).click();
    (bar.querySelector(".ig-kanban-bulk-move") as HTMLButtonElement).click();
    expect(cols()[1]!.cards!.some((c) => c.id === "a")).toBe(true);
    board.remove();
  });

  test("swimlanes render one lane per assignee", () => {
    const board = Kanban({
      columns: [
        { id: "todo", title: "To do", cards: [
          { id: "a", title: "A", assignees: [{ text: "Ana" }] },
          { id: "b", title: "B" },
        ] },
      ],
      swimlanes: "assignee",
    }) as HTMLElement;
    const lanes = board.querySelectorAll(".ig-kanban-swimlane");
    expect(lanes.length).toBe(2);
    expect(board.textContent).toContain("Ana");
    expect(board.textContent).toContain("Unassigned");
  });

  test("card priority is exposed as a data attribute for the side accent", () => {
    const board = Kanban({
      columns: [
        { id: "todo", cards: [
          { id: "a", title: "A", priority: "urgent" },
          { id: "b", title: "B" },
        ] },
      ],
    }) as HTMLElement;
    const a = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    const b = board.querySelector('[data-kanban-card-id="b"]') as HTMLElement;
    expect(a.getAttribute("data-priority")).toBe("urgent");
    expect(b.hasAttribute("data-priority")).toBe(false);
  });

  test("diffKanbanBoards emits net card changes and order updates", () => {
    const base = baseColumns();
    let next = moveKanbanCard(base, { fromId: "a", toColumnId: "done", toIndex: 0 });
    next = updateKanbanCard(next, "b", { title: "B2", priority: "high" });
    next = addKanbanCard(next, "todo", { id: "d", title: "D" });
    next = removeKanbanCard(next, "c");
    expect(kanbanBoardsEqual(base, base)).toBe(true);
    expect(kanbanBoardsEqual(base, next)).toBe(false);

    const changes = diffKanbanBoards(base, next);
    expect(changes.some((c) => c.kind === "card.move" && c.cardId === "a")).toBe(true);
    expect(
      changes.some(
        (c) =>
          c.kind === "card.update" &&
          c.cardId === "b" &&
          c.patch.title === "B2" &&
          c.patch.priority === "high",
      ),
    ).toBe(true);
    expect(
      changes.some((c) => c.kind === "card.create" && c.card.id === "d"),
    ).toBe(true);
    expect(
      changes.some((c) => c.kind === "card.delete" && c.cardId === "c"),
    ).toBe(true);
    const todoOrder = changes.find(
      (c) => c.kind === "column.reorderCards" && c.columnId === "todo",
    );
    const doneOrder = changes.find(
      (c) => c.kind === "column.reorderCards" && c.columnId === "done",
    );
    expect(todoOrder && "cardIds" in todoOrder ? todoOrder.cardIds : []).toEqual(["b", "d"]);
    expect(doneOrder && "cardIds" in doneOrder ? doneOrder.cardIds : []).toEqual(["a"]);
    expect(diffKanbanBoards(base, base)).toEqual([]);
  });

  test("diffKanbanBoards emits column create, update, reorder and delete", () => {
    const base = baseColumns();
    let next: KanbanColumn[] = [
      { ...base[1]!, title: "Finished" },
      base[0]!,
      { id: "archive", title: "Archive", cards: [] },
    ];
    expect(kanbanBoardsEqual(next, next)).toBe(true);
    const changes = diffKanbanBoards(base, next);
    expect(
      changes.some((c) => c.kind === "column.update" && c.columnId === "done"),
    ).toBe(true);
    expect(
      changes.some((c) => c.kind === "column.create" && c.column.id === "archive"),
    ).toBe(true);
    expect(changes.some((c) => c.kind === "columns.reorder")).toBe(true);
    next = [{ ...base[0]!, title: "To do" }];
    const deleted = diffKanbanBoards(base, next);
    expect(deleted.some((c) => c.kind === "column.delete" && c.columnId === "done")).toBe(true);
    expect(deleted.some((c) => c.kind === "card.delete" && c.cardId === "c")).toBe(true);
  });

  test("user records preserve ids for swimlanes and labels", () => {
    const board = Kanban({
      columns: [
        { id: "todo", cards: [
          { id: "a", title: "A", assignees: [{ id: "u1", name: "Ana" }] },
        ] },
      ],
      swimlanes: "assignee",
    }) as HTMLElement;
    expect(board.querySelector('[data-swimlane="u1"]')).not.toBeNull();
    expect(board.textContent).toContain("Ana");
    expect(kanbanUserName({ id: "u1", name: "Ana" })).toBe("Ana");
  });

  test("permissions hide actions, composer and drag", () => {
    const board = Kanban({
      columns: baseColumns(),
      editable: true,
      draggable: true,
      archivable: true,
      selectable: true,
      permissions: {
        editCard: (card) => card.id === "b",
        deleteCard: false,
        addCard: false,
        moveCard: false,
        bulk: false,
        manageColumns: false,
        deleteColumn: false,
        archive: false,
      },
    }) as HTMLElement;
    expect(board.querySelector(".ig-kanban-add-btn")).toBeNull();
    expect(board.querySelector(".ig-kanban-select-all")).toBeNull();
    expect(board.querySelector(".ig-kanban-col-menu")).toBeNull();
    const cardA = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    const cardB = board.querySelector('[data-kanban-card-id="b"]') as HTMLElement;
    expect(cardA.hasAttribute("draggable")).toBe(false);
    expect(cardA.querySelector(".ig-kanban-card-action")).toBeNull();
    expect(cardB.querySelectorAll(".ig-kanban-card-action").length).toBe(2);
  });

  test("batch mode saves deltas and hides the save bar afterwards", () => {
    const saved: unknown[] = [];
    let dirtyChanges: boolean[] = [];
    const board = Kanban({
      columns: baseColumns(),
      draggable: true,
      batch: true,
      onSave: (payload) => {
        saved.push(payload);
      },
      onDirtyChange: (dirty) => dirtyChanges.push(dirty),
    }) as HTMLElement;
    document.body.appendChild(board);
    expect(board.querySelector(".ig-kanban-save-bar")).toBeNull();
    const card = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    card.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }),
    );
    expect(board.querySelector(".ig-kanban-save-bar")).not.toBeNull();
    expect(dirtyChanges).toContain(true);
    (board.querySelector(".ig-kanban-batch-save") as HTMLButtonElement).click();
    expect(saved).toHaveLength(1);
    const payload = saved[0] as { changes: Array<{ kind: string }> };
    expect(payload.changes.some((c) => c.kind === "card.move")).toBe(true);
    expect(board.querySelector(".ig-kanban-save-bar")).toBeNull();
    expect(dirtyChanges[dirtyChanges.length - 1]).toBe(false);
    board.remove();
  });

  test("detail assignee picker stores the selected KanbanUser record", () => {
    const cols = signal<KanbanColumn[]>(baseColumns());
    const board = Kanban({
      columns: cols,
      editable: true,
      users: [{ id: "u1", name: "Ana" }],
      onColumnsChange: (next) => cols(next),
    }) as HTMLElement;
    document.body.appendChild(board);
    (board.querySelector('[data-kanban-card-id="a"]') as HTMLElement).dispatchEvent(
      new MouseEvent("click", { bubbles: true }),
    );
    const select = document.querySelector(".ig-kanban-detail-assignee-select") as HTMLElement;
    const trigger = select.querySelector(".ig-select-trigger") as HTMLElement;
    trigger.click();
    const menu = document.getElementById(trigger.getAttribute("aria-controls")!);
    (menu!.querySelector('.ig-select-option[data-value="u1"]') as HTMLElement).click();
    expect(cols()[0]!.cards![0]!.assignees?.[0]).toMatchObject({
      id: "u1",
      name: "Ana",
    });
    board.remove();
  });

  test("batch autoSave saves after the debounce", async () => {
    let saves = 0;
    const board = Kanban({
      columns: baseColumns(),
      draggable: true,
      batch: true,
      autoSave: 5,
      onSave: () => {
        saves++;
      },
    }) as HTMLElement;
    document.body.appendChild(board);
    const card = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    card.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(saves).toBe(1);
    expect(board.querySelector(".ig-kanban-save-bar")).toBeNull();
    board.remove();
  });

  test("batch discard restores baseline and async save errors stay dirty", async () => {
    let discarded = 0;
    const board = Kanban({
      columns: baseColumns(),
      draggable: true,
      batch: true,
      onSave: () => Promise.reject(new Error("Conflict")),
      onDiscard: () => discarded++,
    }) as HTMLElement;
    document.body.appendChild(board);
    const card = board.querySelector('[data-kanban-card-id="a"]') as HTMLElement;
    card.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }),
    );
    let cols = Array.from(board.querySelectorAll(".ig-kanban-col"));
    expect(cols[1]!.querySelector('[data-kanban-card-id="a"]')).not.toBeNull();
    (board.querySelector(".ig-kanban-batch-save") as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(board.querySelector(".ig-kanban-save-status")!.textContent).toContain("Conflict");
    expect(board.querySelector(".ig-kanban-save-bar")).not.toBeNull();

    (board.querySelector(".ig-kanban-batch-discard") as HTMLButtonElement).click();
    cols = Array.from(board.querySelectorAll(".ig-kanban-col"));
    expect(cols[0]!.querySelector('[data-kanban-card-id="a"]')).not.toBeNull();
    expect(discarded).toBe(1);
    expect(board.querySelector(".ig-kanban-save-bar")).toBeNull();
    board.remove();
  });
});
