import { describe, expect, test } from "bun:test";
import {
  addKanbanCard,
  kanbanAttachmentsCount,
  kanbanChecklistStats,
  kanbanCommentsCount,
  moveKanbanCard,
  removeKanbanCard,
  updateKanbanCard,
  type KanbanColumn,
} from "../src/components/kanban.ts";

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
});
