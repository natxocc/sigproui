import type { Child, PropValue } from "ignajs";
import type { AvatarProps } from "../components/avatar.ts";
import type { ListTagInput } from "../components/list.ts";
import type { FileItem } from "../components/_file-chip.ts";

/** Reminder rule relative to the card due date (minutes before due). */
export interface KanbanReminder {
  minutesBefore: number;
}

/** Checklist item shown on a card; toggling calls the board `onUpdate` /
 * `KanbanCardDetail` callback when present. */
export interface KanbanChecklistItem {
  id?: string;
  label: Child;
  done?: boolean;
}

/** Compact checklist summary (used for read-only cards). */
export interface KanbanChecklistProgress {
  done: number;
  total: number;
}

export type KanbanChecklist = KanbanChecklistProgress | KanbanChecklistItem[];
export type KanbanPriority = "low" | "medium" | "high" | "urgent";
export type KanbanDueFilter = "" | "overdue" | "today" | "week";
export type KanbanCardType = "task" | "bug" | "story" | "epic";
export type KanbanSort = "manual" | "title" | "priority" | "due";
export type KanbanSwimlaneBy = "assignee" | "priority" | "label";

/** App-supplied user record. Preserves the DB id plus any extra properties. */
export interface KanbanUser extends AvatarProps {
  /** Stable user id from your database (recommended for filters/swimlanes). */
  id?: string;
  /** Display name; falls back to `text`/`alt`. */
  name?: string;
}

/** Resolve a user's display name (name → text → alt). */
export const kanbanUserName = (user: KanbanUser | undefined): string =>
  user?.name ?? user?.text ?? user?.alt ?? "";

/** Resolve a user's stable key (id when present, otherwise display name). */
export const kanbanUserKey = (user: KanbanUser | undefined): string =>
  user?.id ?? kanbanUserName(user);

/** Convert a user record to Avatar props while preserving extra fields. */
export const kanbanUserAvatar = (user: KanbanUser): AvatarProps => ({
  ...user,
  alt: user.alt ?? kanbanUserName(user),
});

/** Capability-based permissions derived from the app's roles. All default true. */
export interface KanbanPermissions {
  editCard?: boolean | ((card: KanbanCard, column: KanbanColumn) => boolean);
  addCard?: boolean | ((column: KanbanColumn) => boolean);
  deleteCard?: boolean | ((card: KanbanCard, column: KanbanColumn) => boolean);
  moveCard?: boolean | ((card: KanbanCard, column: KanbanColumn) => boolean);
  archive?: boolean | ((card: KanbanCard, column: KanbanColumn) => boolean);
  bulk?: boolean;
  comments?: boolean;
  manageColumns?: boolean;
  createColumn?: boolean;
  deleteColumn?: boolean | ((column: KanbanColumn) => boolean);
}

export interface KanbanFilters {
  label?: string;
  assignee?: string;
  priority?: KanbanPriority | "";
  due?: KanbanDueFilter;
}

/** One comment shown in `KanbanCardDetail` (and counted on the card). */
export interface KanbanComment {
  id?: string;
  author?: KanbanUser | Child;
  text: Child;
  time?: Child | Date;
  edited?: boolean;
}

/** One entry of the card activity/history trail. */
export interface KanbanActivity {
  id?: string;
  text: Child;
  time?: Child | Date;
  author?: KanbanUser | Child;
}

export type KanbanAttachment = FileItem;

/** One card of a Kanban column. Visual fields accept normal Child content. */
export interface KanbanCard {
  /** Stable id used for drag and drop; unique across the whole board. */
  id: string;
  /** Card title. */
  title?: Child;
  /** Muted preview text, clamped to three lines. */
  description?: Child;
  /** Small labels rendered as `Tag`s (same shape as List tags). */
  tags?: ListTagInput[];
  /** Avatar data (`AvatarProps`) or a custom node shown before the title. */
  avatar?: AvatarProps | Child;
  /** Multiple assignees shown as an overlapping avatar group. */
  assignees?: KanbanUser[];
  /** Due date; overdue dates are highlighted on the card. */
  dueDate?: Date | string | number;
  /** Reminder rules relative to the due date (notify before due). */
  reminders?: KanbanReminder[];
  /** Start date (shown in `KanbanCardDetail` / card meta). */
  startDate?: Date | string | number;
  /** Checklist progress object or full list of items. */
  checklist?: KanbanChecklist;
  /** Comment count or full comment list (count shown on the card, list in
   * `KanbanCardDetail`). */
  comments?: number | KanbanComment[];
  /** Attachment count or full attachment list (count shown on the card, list
   * in `KanbanCardDetail`). */
  attachments?: number | KanbanAttachment[];
  /** Cover image URL rendered at the top of the card. */
  cover?: string;
  priority?: KanbanPriority;
  /** Card kind (task by default when omitted). */
  type?: KanbanCardType;
  /** Story points / estimate. */
  estimate?: number;
  /** Parent card id (for subtasks / hierarchy displays). */
  parentId?: string;
  /** Ids of cards this card depends on. */
  dependsOn?: string[];
  /** Activity / history trail shown in `KanbanCardDetail`. */
  activity?: KanbanActivity[];
  /** Extra content at the bottom of the card (actions, progress…). */
  footer?: Child;
  disabled?: boolean;
  /** Hidden from active columns; shown in the archive dialog when archivable. */
  archived?: boolean;
}

/** One column (lane) of the board. */
export interface KanbanColumn {
  /** Stable id; unique across the whole board. */
  id: string;
  /** Column header text. */
  title?: Child;
  cards?: KanbanCard[];
  /** Background tint for the column track (any CSS color), rendered as a
   *  15% mix over transparent — soft in light and dark themes alike. */
  color?: string;
  /** Maximum number of cards; drops that would exceed it are rejected and the
   * counter shows `count/limit` (red when over). */
  wipLimit?: number;
  /** Hidden from the board; can be restored from the archive dialog. */
  archived?: boolean;
  class?: PropValue<string>;
}

/** Where a dragged card landed. `toIndex` is the insertion index within the
 * target column **after** removing the card from its source column — apply it
 * directly (see `moveKanbanCard`). */
export interface KanbanMove {
  /** Dragged card id. */
  fromId: string;
  /** Column where the card was dropped. */
  toColumnId: string;
  /** Insertion index within the target column. */
  toIndex: number;
}

/** One net change between two board snapshots, suitable for batch persistence. */
export type KanbanChange =
  | { kind: "column.create"; column: KanbanColumn; index: number }
  | {
      kind: "column.update";
      columnId: string;
      patch: Partial<Omit<KanbanColumn, "id" | "cards">>;
    }
  | { kind: "column.delete"; columnId: string }
  | { kind: "columns.reorder"; columnIds: string[] }
  | { kind: "card.create"; columnId: string; card: KanbanCard; index: number }
  | {
      kind: "card.update";
      cardId: string;
      columnId: string;
      patch: Partial<KanbanCard>;
    }
  | { kind: "card.delete"; cardId: string; columnId: string }
  | {
      kind: "card.move";
      cardId: string;
      fromColumnId: string;
      fromIndex: number;
      toColumnId: string;
      toIndex: number;
    }
  | { kind: "column.reorderCards"; columnId: string; cardIds: string[] };

/** Payload handed to `onSave` in batch mode. */
export interface KanbanSavePayload {
  /** Final board state after the edits. */
  columns: KanbanColumn[];
  /** Last saved/loaded snapshot the changes are relative to. */
  baseline: KanbanColumn[];
  /** Net changes to apply to your database in a batch. */
  changes: KanbanChange[];
}

export const cardsOf = (col: KanbanColumn): KanbanCard[] =>
  Array.isArray(col.cards) ? col.cards : [];

/** Number of attachments on a card (list length or numeric count). */
export function kanbanAttachmentsCount(card: KanbanCard): number {
  if (Array.isArray(card.attachments)) return card.attachments.length;
  return typeof card.attachments === "number" ? card.attachments : 0;
}

/** Number of comments on a card (list length or numeric count). */
export function kanbanCommentsCount(card: KanbanCard): number {
  if (Array.isArray(card.comments)) return card.comments.length;
  return typeof card.comments === "number" ? card.comments : 0;
}

/** Resolve a card checklist into `{ done, total }` counts (or null). */
export function kanbanChecklistStats(
  checklist: KanbanChecklist | undefined,
): KanbanChecklistProgress | null {
  if (!checklist) return null;
  if (Array.isArray(checklist)) {
    const total = checklist.length;
    if (total === 0) return null;
    const done = checklist.filter((item) => item.done === true).length;
    return { done, total };
  }
  return checklist.total > 0 ? checklist : null;
}

export const parseKanbanDate = (
  value: Date | string | number | undefined,
): Date | null => {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Apply a KanbanMove to columns. Returns new columns (original untouched). */
export function moveKanbanCard(
  columns: KanbanColumn[],
  move: KanbanMove,
  activity?: Child | Omit<KanbanActivity, "id">,
): KanbanColumn[] {
  const next = columns.map((col) => ({ ...col, cards: cardsOf(col).slice() }));
  let card: KanbanCard | undefined;
  for (const col of next) {
    const i = col.cards!.findIndex((x) => x.id === move.fromId);
    if (i >= 0) {
      card = col.cards!.splice(i, 1)[0];
      break;
    }
  }
  if (!card) return columns;
  const target = next.find((col) => col.id === move.toColumnId);
  if (!target) return columns;
  const idx = Math.max(0, Math.min(move.toIndex, target.cards!.length));
  if (activity != null) {
    const entry: KanbanActivity =
      typeof activity === "object" && activity !== null && "text" in activity
        ? { ...(activity as KanbanActivity) }
        : { text: activity as Child, time: new Date() };
    card = { ...card, activity: [...(card.activity ?? []), entry] };
  }
  target.cards!.splice(idx, 0, card);
  return next;
}

/** Insert a card into a column (at the end by default). Returns new columns. */
export function addKanbanCard(
  columns: KanbanColumn[],
  columnId: string,
  card: KanbanCard,
  index?: number,
): KanbanColumn[] {
  const target = columns.find((col) => col.id === columnId);
  if (!target) return columns;
  const cards = cardsOf(target).slice();
  const at = index == null ? cards.length : Math.max(0, Math.min(index, cards.length));
  cards.splice(at, 0, card);
  return columns.map((col) => (col.id === columnId ? { ...col, cards } : col));
}

/** Patch a card by id anywhere on the board. Returns new columns. */
export function updateKanbanCard(
  columns: KanbanColumn[],
  cardId: string,
  patch: Partial<KanbanCard>,
): KanbanColumn[] {
  let changed = false;
  const next = columns.map((col) => {
    const cards = cardsOf(col);
    if (!cards.some((card) => card.id === cardId)) return col;
    changed = true;
    return {
      ...col,
      cards: cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card)),
    };
  });
  return changed ? next : columns;
}

/** Append an activity entry to a card. Returns new columns. */
export function addKanbanActivity(
  columns: KanbanColumn[],
  cardId: string,
  activity: Child | Omit<KanbanActivity, "id">,
): KanbanColumn[] {
  const found = columns.flatMap((col) => cardsOf(col)).find((c) => c.id === cardId);
  if (!found) return columns;
  const entry: KanbanActivity =
    typeof activity === "object" && activity !== null && "text" in activity
      ? { ...(activity as KanbanActivity) }
      : { text: activity as Child, time: new Date() };
  return updateKanbanCard(columns, cardId, {
    activity: [...(found.activity ?? []), entry],
  });
}

/** Remove a card by id anywhere on the board. Returns new columns. */
export function removeKanbanCard(
  columns: KanbanColumn[],
  cardId: string,
): KanbanColumn[] {
  let changed = false;
  const next = columns.map((col) => {
    const cards = cardsOf(col);
    if (!cards.some((card) => card.id === cardId)) return col;
    changed = true;
    return { ...col, cards: cards.filter((card) => card.id !== cardId) };
  });
  return changed ? next : columns;
}

let duplicateSeq = 0;

/** Duplicate a card in the same column, right after the original. */
export function duplicateKanbanCard(
  columns: KanbanColumn[],
  cardId: string,
  newId?: string,
): KanbanColumn[] {
  for (const col of columns) {
    const cards = cardsOf(col);
    const index = cards.findIndex((card) => card.id === cardId);
    if (index < 0) continue;
    const original = cards[index]!;
    const id = newId ?? `${cardId}-copy-${++duplicateSeq}`;
    const copy: KanbanCard = {
      ...original,
      id,
      title: original.title != null ? original.title : original.id,
      activity: undefined,
    };
    const next = cards.slice();
    next.splice(index + 1, 0, copy);
    return columns.map((c) => (c.id === col.id ? { ...c, cards: next } : c));
  }
  return columns;
}

const PRIORITY_RANK: Record<KanbanPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const kanbanPriorityRank = (priority: KanbanPriority | undefined): number =>
  priority ? PRIORITY_RANK[priority] : 4;

/** True when adding `dependencyId` to `cardId` would create a dependency cycle. */
export function kanbanDependsOnCycle(
  cards: KanbanCard[],
  cardId: string,
  dependencyId: string,
): boolean {
  if (cardId === dependencyId) return true;
  const byId = new Map(cards.map((card) => [card.id, card]));
  const stack = [dependencyId];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === cardId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) stack.push(dep);
  }
  return false;
}

/** Sort every column's cards by the given criterion. Returns new columns. */
export function sortKanbanCards(
  columns: KanbanColumn[],
  sort: KanbanSort,
): KanbanColumn[] {
  if (sort === "manual") return columns;
  return columns.map((col) => {
    const cards = cardsOf(col).slice();
    cards.sort((a, b) => {
      if (sort === "priority") {
        return kanbanPriorityRank(a.priority) - kanbanPriorityRank(b.priority);
      }
      if (sort === "due") {
        const da = parseKanbanDate(a.dueDate)?.getTime() ?? Infinity;
        const db = parseKanbanDate(b.dueDate)?.getTime() ?? Infinity;
        return da - db;
      }
      const ta = typeof a.title === "string" ? a.title : a.title != null && a.title !== false ? String(a.title) : "";
      const tb = typeof b.title === "string" ? b.title : b.title != null && b.title !== false ? String(b.title) : "";
      return ta.localeCompare(tb, undefined, { numeric: true, sensitivity: "base" });
    });
    return { ...col, cards };
  });
}

const kanbanValuesEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, i) => kanbanValuesEqual(value, b[i]));
  }
  if (
    a &&
    b &&
    typeof a === "object" &&
    typeof b === "object" &&
    typeof a !== "function" &&
    typeof b !== "function"
  ) {
    if (
      typeof Node !== "undefined" &&
      ((a instanceof Node) || (b instanceof Node))
    ) {
      return false;
    }
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (
        !kanbanValuesEqual(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        )
      ) {
        return false;
      }
    }
    return true;
  }
  return false;
};

/** Deep value equality for board snapshots (Child/DOM nodes compare by reference). */
export function kanbanBoardsEqual(a: KanbanColumn[], b: KanbanColumn[]): boolean {
  return kanbanValuesEqual(a, b);
}

const diffFields = <T extends object>(
  before: T,
  after: T,
  omit: string[],
): Partial<T> => {
  const patch: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (omit.includes(key)) continue;
    const a = (before as Record<string, unknown>)[key];
    const b = (after as Record<string, unknown>)[key];
    if (!kanbanValuesEqual(a, b)) patch[key] = b;
  }
  return patch as Partial<T>;
};

/**
 * Compute the net delta between a baseline board and a modified board.
 * The result is ordered so it can be applied sequentially (create columns and
 * cards, update/move, delete cards, update/reorder columns, delete columns).
 */
export function diffKanbanBoards(
  baseline: KanbanColumn[],
  next: KanbanColumn[],
): KanbanChange[] {
  const changes: KanbanChange[] = [];
  const baseCols = new Map(baseline.map((col, index) => [col.id, { col, index }]));
  const nextCols = new Map(next.map((col, index) => [col.id, { col, index }]));
  const baseCards = new Map<
    string,
    { card: KanbanCard; columnId: string; index: number }
  >();
  const nextCards = new Map<
    string,
    { card: KanbanCard; columnId: string; index: number }
  >();
  for (const col of baseline) {
    cardsOf(col).forEach((card, index) =>
      baseCards.set(card.id, { card, columnId: col.id, index }),
    );
  }
  for (const col of next) {
    cardsOf(col).forEach((card, index) =>
      nextCards.set(card.id, { card, columnId: col.id, index }),
    );
  }

  // 1. New columns (cards are emitted separately so they keep their ids).
  next.forEach((col, index) => {
    if (baseCols.has(col.id)) return;
    const meta = { ...col } as KanbanColumn;
    delete meta.cards;
    changes.push({
      kind: "column.create",
      column: { ...meta, cards: [] },
      index,
    });
  });

  // 2. New cards.
  for (const col of next) {
    cardsOf(col).forEach((card, index) => {
      if (baseCards.has(card.id)) return;
      changes.push({ kind: "card.create", columnId: col.id, card, index });
    });
  }

  // 3. Updates and moves of existing cards.
  for (const col of next) {
    cardsOf(col).forEach((card, index) => {
      const baseEntry = baseCards.get(card.id);
      if (!baseEntry) return;
      const patch = diffFields(baseEntry.card, card, ["id"]);
      if (Object.keys(patch).length > 0) {
        changes.push({
          kind: "card.update",
          cardId: card.id,
          columnId: col.id,
          patch,
        });
      }
      if (baseEntry.columnId !== col.id) {
        changes.push({
          kind: "card.move",
          cardId: card.id,
          fromColumnId: baseEntry.columnId,
          fromIndex: baseEntry.index,
          toColumnId: col.id,
          toIndex: index,
        });
      }
    });
  }

  // 4. Deleted cards (including cards of deleted columns).
  for (const [cardId, entry] of baseCards) {
    if (nextCards.has(cardId)) continue;
    changes.push({
      kind: "card.delete",
      cardId,
      columnId: entry.columnId,
    });
  }

  // 5. Column metadata updates.
  for (const col of next) {
    const baseEntry = baseCols.get(col.id);
    if (!baseEntry) continue;
    const patch = diffFields(baseEntry.col, col, ["id", "cards"]);
    if (Object.keys(patch).length > 0) {
      changes.push({ kind: "column.update", columnId: col.id, patch });
    }
  }

  // 6. Final card order inside existing columns.
  for (const col of next) {
    const baseEntry = baseCols.get(col.id);
    if (!baseEntry) continue;
    const beforeIds = cardsOf(baseEntry.col).map((card) => card.id);
    const afterIds = cardsOf(col).map((card) => card.id);
    if (
      beforeIds.length !== afterIds.length ||
      beforeIds.some((id, i) => id !== afterIds[i])
    ) {
      changes.push({
        kind: "column.reorderCards",
        columnId: col.id,
        cardIds: afterIds,
      });
    }
  }

  // 7. Final column order when the relative order of surviving columns changed.
  const baseCommonIds = baseline
    .map((col) => col.id)
    .filter((id) => nextCols.has(id));
  const nextCommonIds = next
    .map((col) => col.id)
    .filter((id) => baseCols.has(id));
  if (
    baseCommonIds.length !== nextCommonIds.length ||
    baseCommonIds.some((id, i) => id !== nextCommonIds[i])
  ) {
    changes.push({
      kind: "columns.reorder",
      columnIds: next.map((col) => col.id),
    });
  }

  // 8. Deleted columns (after their cards were deleted above).
  for (const col of baseline) {
    if (nextCols.has(col.id)) continue;
    changes.push({ kind: "column.delete", columnId: col.id });
  }

  return changes;
}
