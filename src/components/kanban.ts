import { h, signal } from "sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import {
  clearDropMarks,
  createDnd,
  getCurrentDragId,
  markDrop,
  reorderById,
} from "../core/dnd.ts";
import type { DragMove } from "../core/dnd.ts";
import { useStateValue } from "../core/state.ts";
import { onCleanup, uid } from "../primitives/dom.ts";
import { t } from "../lang/index.ts";
import { formatDate } from "../lang/format.ts";
import { Avatar, AvatarGroup } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Tag } from "./tag.ts";
import type { ListTagInput } from "./list.ts";
import type { FileItem } from "./_file-chip.ts";
import { Button } from "./button.ts";
import { Icon } from "./icon.ts";
import { ColorPicker } from "./color-picker.ts";
import { Dialog } from "./dialog.ts";
import { DropdownMenu } from "./dropdown-menu.ts";
import type { MenuEntry } from "./menu.ts";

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

export interface KanbanFilters {
  label?: string;
  assignee?: string;
  priority?: KanbanPriority | "";
  due?: KanbanDueFilter;
}

/** One comment shown in `KanbanCardDetail` (and counted on the card). */
export interface KanbanComment {
  id?: string;
  author?: AvatarProps | Child;
  text: Child;
  time?: Child | Date;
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
  assignees?: AvatarProps[];
  /** Due date; overdue dates are highlighted on the card. */
  dueDate?: Date | string | number;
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

export interface KanbanProps {
  /** Columns rendered on the board. Replacing it re-renders the board. */
  columns?: PropValue<KanbanColumn[]>;
  /** Board title, shown in the board header (left). The header also hosts the
   * editing controls when `editable` is true. */
  title?: Child;
  /** Enables drag-and-drop of cards between and within columns. */
  draggable?: boolean;
  /** Called when a card is dropped at a new position. */
  onMove?: (move: KanbanMove) => void;
  /** Called when a card is activated (click, Enter or Space) — typically opens
   * a `KanbanCardDetail` / Dialog. */
  onCardClick?: (card: KanbanCard, column: KanbanColumn, event: MouseEvent | KeyboardEvent) => void;
  /** Show a search input in the board toolbar. */
  searchable?: boolean;
  /** Show filter controls (label, assignee, priority, due date) in the toolbar. */
  filterable?: boolean;
  /** Search text (controlled getter); with a plain string acts as seed. */
  query?: PropValue<string>;
  onQueryChange?: (query: string) => void;
  /** Active filters (controlled getter); with a plain object acts as seed. */
  filters?: PropValue<KanbanFilters>;
  onFiltersChange?: (filters: KanbanFilters) => void;
  /** Enable per-column collapse buttons. */
  collapsible?: boolean;
  /** Enable archive/restore for cards and columns (archive dialog in header). */
  archivable?: boolean;
  /** Ask before deleting a card or column (default true). */
  confirmDelete?: boolean;
  /**
   * Board editing mode: the board header gains an "add group" button and a
   * bulk-rename toggle (all column titles become inputs at once — Enter
   * commits them in a single change, Escape cancels); each column gets a
   * delete button and a soft-palette color picker; columns can be reordered
   * by dragging their headers. With a plain `columns` array the board manages
   * its own state; with a getter it is controlled — every structural change
   * goes through `onColumnsChange`.
   */
  editable?: boolean;
  /** Called with the proposed columns after any structural edit (editable). */
  onColumnsChange?: (next: KanbanColumn[]) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const cardsOf = (col: KanbanColumn): KanbanCard[] =>
  Array.isArray(col.cards) ? col.cards : [];

const renderTag = (tag: ListTagInput): Element =>
  typeof tag === "string"
    ? Tag({}, tag)
    : Tag({ variant: tag.variant }, tag.label);

/** Best-effort text extraction from a Child (used for search/filter/screen readers). */
const childText = (value: Child | undefined): string => {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map((v) => childText(v as Child)).join(" ");
  if (typeof value === "function") {
    try {
      return childText(value() as Child);
    } catch {
      return "";
    }
  }
  if (typeof Node !== "undefined" && value instanceof Node) {
    return (value.textContent ?? "").trim();
  }
  return "";
};

const tagLabel = (tag: ListTagInput): string =>
  typeof tag === "string" ? tag : childText(tag.label);

/* ---- column drag ids -------------------------------------------------- */

/** Column reordering drags use prefixed ids so card drops and column drops
 * never accept each other (see the `canAccept` guards below). */
const COL_PREFIX = "__kanban-col__:";
const colDragId = (id: string): string => COL_PREFIX + id;
const isColDragId = (id: string): boolean => id.startsWith(COL_PREFIX);
const stripColPrefix = (id: string): string =>
  isColDragId(id) ? id.slice(COL_PREFIX.length) : id;

/* ---- column colors ------------------------------------------------------ */

/** Soft palette offered by the per-column color picker (`ColorPicker` in
 * "palette" mode). The first entry is neutral: picking it clears the tint
 * (`column.color` goes back to undefined). Any CSS color still works when set
 * programmatically; the board renders it as a 15% mix. */
const NEUTRAL = "#FFFFFF";
const SOFT_PRESETS = [NEUTRAL, "#BFDBFE", "#BBF7D0", "#FDE68A", "#FECACA", "#DDD6FE", "#A5F3FC"];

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

const parseDueDate = (value: Date | string | number | undefined): Date | null => {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const priorityLabel = (priority: KanbanPriority): (() => string) => {
  const key =
    priority === "low"
      ? "sp.priorityLow"
      : priority === "medium"
        ? "sp.priorityMedium"
        : priority === "high"
          ? "sp.priorityHigh"
          : "sp.priorityUrgent";
  return t(key);
};

const COMMENT_SVG = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "13",
      height: "13",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    }),
  );

/** Apply a KanbanMove to columns. Returns new columns (original untouched). */
export function moveKanbanCard(columns: KanbanColumn[], move: KanbanMove): KanbanColumn[] {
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

/**
 * Kanban — horizontal board of columns with draggable cards. Built on the same
 * native HTML5 DnD base as Drag/List/Tree (`createDnd`): drop a card on another
 * to place it before/after, or on empty column space to append. `onMove` hands
 * back a resolved `{ fromId, toColumnId, toIndex }`; apply it with
 * `moveKanbanCard()`.
 *
 *   Kanban({
 *     title: "Sprint board",
 *     columns: [
 *       { id: "todo", title: "To do", cards: [{ id: "c1", title: "Ship it" }] },
 *     ],
 *     draggable: true,
 *     onMove: (move) => columns(moveKanbanCard(columns(), move)),
 *   })
 */
export function Kanban(props: KanbanProps = {}): Element {
  const {
    columns,
    title,
    draggable = false,
    editable = false,
    onMove,
    onCardClick,
    searchable = false,
    filterable = false,
    query,
    onQueryChange,
    filters,
    onFiltersChange,
    collapsible = false,
    archivable = false,
    confirmDelete = true,
    onColumnsChange,
    class: cls,
    ...rest
  } = props;

  // Plain array prop → the board owns subsequent structural changes (and still
  // reports them through `onColumnsChange`). Getter prop → controlled mode:
  // every change goes through `onColumnsChange` and the consumer updates their
  // own source. Same semantics as Tree/List.
  const state = useStateValue(
    columns as PropValue<KanbanColumn[]> | undefined,
    [] as KanbanColumn[],
    onColumnsChange,
  );
  const getColumns = state.read;

  const dragKey = signal<string | null>(null); // dragged card id
  const colDragKey = signal<string | null>(null); // dragged column id
  const bulkRename = signal(false); // all titles are inputs at once
  const drafts = signal<Record<string, string>>({}); // pending title edits
  const addingColumn = signal<string | null>(null); // column with quick-add form
  const addDraft = signal("");
  const editingCard = signal<string | null>(null); // card with inline title edit
  const editDraft = signal("");
  const collapsedCols = signal<Set<string>>(new Set());
  const liveMessage = signal("");
  const queryState = useStateValue<string>(query, "", onQueryChange);
  const filtersState = useStateValue<KanbanFilters>(filters, {}, onFiltersChange);
  const pendingDelete = signal<{
    kind: "card" | "column";
    id: string;
    title: string;
  } | null>(null);
  const showArchive = signal(false);
  const renamingColumn = signal<string | null>(null);
  const renameDraft = signal("");
  const editingWip = signal<string | null>(null);
  const wipDraft = signal("");

  /* ---- structural edits (editable boards) -------------------------------- */

  const commit = (next: KanbanColumn[]): void => state.write(next);

  const addColumn = (): void => {
    commit([...getColumns(), { id: uid("sp-kanban-col"), title: t("sp.newGroup")() }]);
  };

  const deleteColumn = (id: string): void => {
    commit(getColumns().filter((c) => c.id !== id));
  };

  // The picker stores clean hex values; the neutral first swatch clears them.
  const setColor = (id: string, hex: string): void => {
    commit(
      getColumns().map((c) => {
        if (c.id !== id) return c;
        const next = { ...c };
        if (hex && hex !== NEUTRAL) next.color = hex;
        else delete next.color;
        return next;
      }),
    );
  };

  const moveColumn = (move: DragMove): void => {
    commit(
      reorderById(getColumns(), {
        fromId: stripColPrefix(move.fromId),
        toId: stripColPrefix(move.toId),
        position: move.position,
      }),
    );
  };

  /* ---- bulk rename -------------------------------------------------------- */

  const setDraft = (id: string, value: string): void => {
    drafts({ ...drafts(), [id]: value });
  };

  // Enter (or the toggle button) commits every pending title in one change;
  // empty inputs keep the previous title. Esc cancels without committing.
  const commitBulk = (): void => {
    const d = drafts();
    const prev = getColumns();
    const next = prev.map((c) => {
      const v = (d[c.id] ?? "").trim();
      return v && v !== c.title ? { ...c, title: v } : c;
    });
    bulkRename(false);
    drafts({});
    if (next.some((c, i) => c !== prev[i])) commit(next);
  };

  const cancelBulk = (): void => {
    bulkRename(false);
    drafts({});
  };

  let boardRoot: HTMLElement | null = null;
  const toggleBulk = (): void => {
    if (bulkRename()) {
      commitBulk();
      return;
    }
    drafts({});
    bulkRename(true);
    requestAnimationFrame(() => boardRoot?.querySelector<HTMLInputElement>(".sp-kanban-rename")?.focus());
  };

  /* ---- quick card CRUD (editable boards) --------------------------------- */

  const startAddCard = (columnId: string): void => {
    addingColumn(columnId);
    addDraft("");
    requestAnimationFrame(() =>
      boardRoot?.querySelector<HTMLInputElement>(".sp-kanban-add-input")?.focus(),
    );
  };

  const cancelAddCard = (): void => {
    addingColumn(null);
    addDraft("");
  };

  const commitAddCard = (columnId: string): void => {
    const title = addDraft().trim();
    if (!title) return;
    commit(
      addKanbanCard(getColumns(), columnId, {
        id: uid("sp-kanban-card"),
        title,
      }),
    );
    cancelAddCard();
  };

  const startEditCard = (card: KanbanCard): void => {
    editingCard(card.id);
    editDraft(typeof card.title === "string" ? card.title : "");
    requestAnimationFrame(() =>
      boardRoot?.querySelector<HTMLInputElement>(".sp-kanban-card-edit")?.focus(),
    );
  };

  const cancelEditCard = (): void => {
    editingCard(null);
    editDraft("");
  };

  const commitEditCard = (cardId: string): void => {
    const title = editDraft().trim();
    if (title) commit(updateKanbanCard(getColumns(), cardId, { title }));
    cancelEditCard();
  };

  const deleteCard = (cardId: string): void => {
    commit(removeKanbanCard(getColumns(), cardId));
  };

  const requestDeleteCard = (card: KanbanCard): void => {
    if (confirmDelete) {
      pendingDelete({
        kind: "card",
        id: card.id,
        title: childText(card.title) || card.id,
      });
    } else {
      deleteCard(card.id);
    }
  };

  const requestDeleteColumn = (col: KanbanColumn): void => {
    if (confirmDelete) {
      pendingDelete({
        kind: "column",
        id: col.id,
        title: childText(col.title) || col.id,
      });
    } else {
      deleteColumn(col.id);
    }
  };

  const confirmPendingDelete = (): void => {
    const pending = pendingDelete();
    if (!pending) return;
    if (pending.kind === "card") deleteCard(pending.id);
    else deleteColumn(pending.id);
    pendingDelete(null);
  };

  /* ---- archive & column actions ----------------------------------------------- */

  const activeCards = (col: KanbanColumn): KanbanCard[] =>
    cardsOf(col).filter((card) => !card.archived);

  const archiveCard = (cardId: string): void => {
    commit(updateKanbanCard(getColumns(), cardId, { archived: true }));
  };

  const restoreCard = (cardId: string): void => {
    commit(updateKanbanCard(getColumns(), cardId, { archived: false }));
  };

  const archiveColumn = (colId: string): void => {
    commit(
      getColumns().map((col) => (col.id === colId ? { ...col, archived: true } : col)),
    );
  };

  const restoreColumn = (colId: string): void => {
    commit(
      getColumns().map((col) => (col.id === colId ? { ...col, archived: false } : col)),
    );
  };

  const archiveCardsInColumn = (colId: string): void => {
    commit(
      getColumns().map((col) =>
        col.id === colId
          ? {
              ...col,
              cards: cardsOf(col).map((card) =>
                card.archived ? card : { ...card, archived: true },
              ),
            }
          : col,
      ),
    );
  };

  const duplicateColumn = (col: KanbanColumn): void => {
    const copy: KanbanColumn = {
      ...col,
      id: uid("sp-kanban-col"),
      title: `${childText(col.title)} (${t("sp.copy")()})`,
      archived: false,
      cards: cardsOf(col).map((card) => ({
        ...card,
        id: uid("sp-kanban-card"),
        archived: false,
      })),
    };
    const cols = getColumns();
    const index = cols.findIndex((c) => c.id === col.id);
    const next = cols.slice();
    next.splice(index + 1, 0, copy);
    commit(next);
  };

  const startRenameColumn = (col: KanbanColumn): void => {
    renamingColumn(col.id);
    renameDraft(childText(col.title));
    requestAnimationFrame(() =>
      boardRoot?.querySelector<HTMLInputElement>(".sp-kanban-rename-single")?.focus(),
    );
  };

  const cancelRenameColumn = (): void => {
    renamingColumn(null);
    renameDraft("");
  };

  const commitRenameColumn = (colId: string): void => {
    const value = renameDraft().trim();
    if (value) {
      commit(
        getColumns().map((col) =>
          col.id === colId ? { ...col, title: value } : col,
        ),
      );
    }
    cancelRenameColumn();
  };

  const startEditWip = (col: KanbanColumn): void => {
    editingWip(col.id);
    wipDraft(col.wipLimit != null ? String(col.wipLimit) : "");
    requestAnimationFrame(() =>
      boardRoot?.querySelector<HTMLInputElement>(".sp-kanban-wip-input")?.focus(),
    );
  };

  const cancelEditWip = (): void => {
    editingWip(null);
    wipDraft("");
  };

  const commitEditWip = (colId: string): void => {
    const parsed = Number.parseInt(wipDraft().trim(), 10);
    const next = Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
    commit(
      getColumns().map((col) =>
        col.id === colId ? { ...col, wipLimit: next } : col,
      ),
    );
    cancelEditWip();
  };

  /* ---- column header --------------------------------------------------------- */

  const titleNode = (col: KanbanColumn): Child => {
    if (bulkRename()) {
      return h("input", {
        class: "sp-input sp-kanban-rename",
        type: "text",
        value: () => drafts()[col.id] ?? (typeof col.title === "string" ? col.title : ""),
        draggable: false,
        oninput: (e: Event) => setDraft(col.id, (e.target as HTMLInputElement).value),
        onkeydown: (e: KeyboardEvent) => {
          if (e.key === "Enter") commitBulk();
          else if (e.key === "Escape") cancelBulk();
        },
      });
    }
    if (renamingColumn() === col.id) {
      return h("input", {
        class: "sp-input sp-kanban-rename sp-kanban-rename-single",
        type: "text",
        value: () => renameDraft(),
        draggable: false,
        oninput: (e: Event) => renameDraft((e.target as HTMLInputElement).value),
        onkeydown: (e: KeyboardEvent) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitRenameColumn(col.id);
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancelRenameColumn();
          }
        },
      });
    }
    return h("span", { class: "sp-kanban-col-title" }, col.title ?? "");
  };

  /* ---- cards ------------------------------------------------------------------ */

  // Locate a card by id: which column holds it and at what index.
  const locate = (id: string): { col: KanbanColumn; index: number } | null => {
    for (const col of getColumns()) {
      const i = cardsOf(col).findIndex((c) => c.id === id);
      if (i >= 0) return { col, index: i };
    }
    return null;
  };

  // Card drops must not bubble into the column body drop zone — but column
  // reordering drags must keep bubbling up to the track (which marks before/after).
  const stopCardDrag = (e: DragEvent): void => {
    if (!isColDragId(getCurrentDragId() ?? "")) e.stopPropagation();
  };

  /* ---- filtering -------------------------------------------------------------- */

  const filterActive = (): boolean => {
    const q = queryState.read().trim();
    const f = filtersState.read();
    return q !== "" || Boolean(f.label || f.assignee || f.priority || f.due);
  };

  const cardMatches = (card: KanbanCard): boolean => {
    const q = queryState.read().trim().toLowerCase();
    if (q) {
      const haystack = [
        childText(card.title),
        childText(card.description),
        ...(card.tags ?? []).map(tagLabel),
        ...(card.assignees ?? []).map((a) => a.text ?? a.alt ?? ""),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    const f = filtersState.read();
    if (f.label) {
      if (!(card.tags ?? []).some((tag) => tagLabel(tag) === f.label)) return false;
    }
    if (f.assignee) {
      const names = (card.assignees ?? []).map((a) => a.text ?? a.alt ?? "");
      if (!names.includes(f.assignee)) return false;
    }
    if (f.priority && card.priority !== f.priority) return false;
    if (f.due) {
      const due = parseDueDate(card.dueDate);
      if (!due) return false;
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const todayEnd = todayStart + 24 * 60 * 60 * 1000 - 1;
      const time = due.getTime();
      if (f.due === "overdue" && !(time < now.getTime())) return false;
      if (f.due === "today" && !(time >= todayStart && time <= todayEnd)) return false;
      if (f.due === "week" && !(time >= todayStart && time <= todayStart + 7 * 24 * 60 * 60 * 1000)) {
        return false;
      }
    }
    return true;
  };

  const visibleCards = (col: KanbanColumn): KanbanCard[] =>
    activeCards(col).filter(cardMatches);

  const allLabels = (): string[] => {
    const set = new Set<string>();
    for (const col of getColumns()) {
      for (const card of activeCards(col)) {
        for (const tag of card.tags ?? []) {
          const label = tagLabel(tag);
          if (label) set.add(label);
        }
      }
    }
    return Array.from(set).sort();
  };

  const allAssignees = (): string[] => {
    const set = new Set<string>();
    for (const col of getColumns()) {
      for (const card of activeCards(col)) {
        for (const assignee of card.assignees ?? []) {
          const name = assignee.text ?? assignee.alt ?? "";
          if (name) set.add(name);
        }
      }
    }
    return Array.from(set).sort();
  };

  const setFilter = <K extends keyof KanbanFilters>(
    key: K,
    value: KanbanFilters[K] | "",
  ): void => {
    const next = { ...filtersState.read() };
    if (value === "" || value == null) delete next[key];
    else next[key] = value as KanbanFilters[K];
    filtersState.write(next);
  };

  const clearFilters = (): void => {
    queryState.write("");
    filtersState.write({});
  };

  const filterSelect = (
    value: () => string,
    onChange: (value: string) => void,
    placeholderKey: string,
    options: () => Array<{ value: string; label: string }>,
  ): Element =>
    h(
      "select",
      {
        class: "sp-input sp-kanban-filter",
        value,
        onchange: (event: Event) => onChange((event.target as HTMLSelectElement).value),
      },
      () => [
        h("option", { value: "" }, t(placeholderKey)),
        ...options().map((option) => h("option", { value: option.value }, option.label)),
      ],
    );

  /* ---- WIP limits & announcements --------------------------------------------- */

  const exceedsWip = (targetCol: KanbanColumn, movingCardId?: string): boolean => {
    const limit = targetCol.wipLimit;
    if (limit == null || limit <= 0) return false;
    if (activeCards(targetCol).length < limit) return false;
    if (movingCardId) {
      const source = locate(movingCardId);
      if (source && source.col.id === targetCol.id) return false;
    }
    return true;
  };

  const announce = (message: string): void => {
    liveMessage("");
    requestAnimationFrame(() => liveMessage(message));
  };

  const columnTitle = (col: KanbanColumn): string => childText(col.title) || col.id;

  /* ---- touch drag & drop (pointer fallback) ---------------------------------- */

  let lastTouchDragAt = 0;
  let touchGhost: HTMLElement | null = null;
  let touchCardId: string | null = null;

  const removeTouchGhost = (): void => {
    touchGhost?.remove();
    touchGhost = null;
  };

  type TouchTarget =
    | { kind: "card"; el: HTMLElement; id: string; position: "before" | "after" }
    | { kind: "column"; el: HTMLElement; id: string };

  const resolveTouchTarget = (x: number, y: number): TouchTarget | null => {
    if (typeof document === "undefined") return null;
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const cardEl = el?.closest?.("[data-kanban-card-id]") as HTMLElement | null;
    if (cardEl) {
      const id = cardEl.dataset.kanbanCardId;
      if (!id) return null;
      const rect = cardEl.getBoundingClientRect();
      const position = y < rect.top + rect.height / 2 ? "before" : "after";
      return { kind: "card", el: cardEl, id, position };
    }
    const colEl = el?.closest?.("[data-kanban-column-id]") as HTMLElement | null;
    if (colEl) {
      const id = colEl.dataset.kanbanColumnId;
      if (id) return { kind: "column", el: colEl, id };
    }
    return null;
  };

  const attachTouchDrag = (el: HTMLElement, card: KanbanCard): void => {
    let timer: number | undefined;
    let startX = 0;
    let startY = 0;
    let dragging = false;

    const clearTimer = (): void => {
      if (timer != null) {
        clearTimeout(timer);
        timer = undefined;
      }
    };

    const moveGhost = (x: number, y: number): void => {
      if (touchGhost) {
        touchGhost.style.left = `${x - 24}px`;
        touchGhost.style.top = `${y - 18}px`;
      }
      const target = resolveTouchTarget(x, y);
      clearDropMarks();
      if (target && target.id !== touchCardId) {
        markDrop(target.el, target.kind === "card" ? target.position : "inside");
      }
    };

    const begin = (): void => {
      dragging = true;
      touchCardId = card.id;
      lastTouchDragAt = Date.now();
      dragKey(card.id);
      touchGhost = h(
        "div",
        { class: "sp-kanban-drag-ghost", "aria-hidden": "true" },
        childText(card.title) || card.id,
      ) as HTMLElement;
      const rect = el.getBoundingClientRect();
      touchGhost.style.width = `${Math.min(rect.width, 240)}px`;
      document.body.appendChild(touchGhost);
    };

    const finish = (x: number, y: number): void => {
      const fromId = touchCardId;
      const target = resolveTouchTarget(x, y);
      removeTouchGhost();
      clearDropMarks();
      dragKey(null);
      touchCardId = null;
      dragging = false;
      if (!fromId || !onMove || !target || target.id === fromId) return;
      if (target.kind === "card") {
        const targetLoc = locate(target.id);
        if (!targetLoc || exceedsWip(targetLoc.col, fromId)) return;
        let toIndex = targetLoc.index + (target.position === "after" ? 1 : 0);
        const source = locate(fromId);
        if (source && source.col.id === targetLoc.col.id && source.index < toIndex) {
          toIndex -= 1;
        }
        onMove({ fromId, toColumnId: targetLoc.col.id, toIndex });
        announce(
          t("sp.cardMoved", {
            card: childText(card.title) || card.id,
            column: columnTitle(targetLoc.col),
          })(),
        );
      } else {
        const targetCol = getColumns().find((c) => c.id === target.id);
        if (!targetCol || exceedsWip(targetCol, fromId)) return;
        onMove({
          fromId,
          toColumnId: targetCol.id,
          toIndex: cardsOf(targetCol).length,
        });
        announce(
          t("sp.cardMoved", {
            card: childText(card.title) || card.id,
            column: columnTitle(targetCol),
          })(),
        );
      }
    };

    const handleStart = (event: TouchEvent): void => {
      if (event.touches.length !== 1) return;
      const targetEl = event.target as HTMLElement | null;
      if (targetEl?.closest?.("button,input,textarea,select,a")) return;
      const touch = event.touches[0]!;
      startX = touch.clientX;
      startY = touch.clientY;
      clearTimer();
      timer = window.setTimeout(() => {
        timer = undefined;
        begin();
      }, 220);
    };

    const handleMove = (event: TouchEvent): void => {
      const touch = event.touches[0];
      if (!touch) return;
      if (!dragging) {
        if (
          timer != null &&
          (Math.abs(touch.clientX - startX) > 8 || Math.abs(touch.clientY - startY) > 8)
        ) {
          clearTimer();
        }
        return;
      }
      event.preventDefault();
      moveGhost(touch.clientX, touch.clientY);
    };

    const handleEnd = (event: TouchEvent): void => {
      clearTimer();
      const touch = event.changedTouches[0];
      if (dragging) {
        lastTouchDragAt = Date.now();
        finish(touch?.clientX ?? 0, touch?.clientY ?? 0);
      }
      dragging = false;
      touchCardId = null;
    };

    const handleCancel = (): void => {
      clearTimer();
      if (dragging) {
        lastTouchDragAt = Date.now();
        removeTouchGhost();
        clearDropMarks();
        dragKey(null);
      }
      dragging = false;
      touchCardId = null;
    };

    el.addEventListener("touchstart", handleStart, { passive: true });
    el.addEventListener("touchmove", handleMove, { passive: false });
    el.addEventListener("touchend", handleEnd);
    el.addEventListener("touchcancel", handleCancel);
    onCleanup(el, () => {
      clearTimer();
      el.removeEventListener("touchstart", handleStart);
      el.removeEventListener("touchmove", handleMove);
      el.removeEventListener("touchend", handleEnd);
      el.removeEventListener("touchcancel", handleCancel);
      if (dragging) {
        removeTouchGhost();
        clearDropMarks();
        dragKey(null);
      }
    });
  };

  const cardNode = (card: KanbanCard, col: KanbanColumn): Element => {
    const dnd = draggable
      ? createDnd({
          id: card.id,
          canDrag: !card.disabled,
          canDrop: true,
          // Reject column-reorder drags and drops into full WIP columns.
          canAccept: (from) => !isColDragId(from) && !exceedsWip(col, from),
          onDragChange: (v) => dragKey(v ? card.id : null),
          onDrop: (move) => {
            if (!onMove) return;
            const target = locate(move.toId);
            if (!target) return;
            if (exceedsWip(target.col, move.fromId)) return;
            let toIndex = move.position === "before" ? target.index : target.index + 1;
            // Same-column moves shift indices once the card is removed.
            const source = locate(move.fromId);
            if (source && source.col.id === target.col.id && source.index < toIndex) toIndex -= 1;
            onMove({ fromId: move.fromId, toColumnId: target.col.id, toIndex });
            announce(
              t("sp.cardMoved", {
                card: childText(card.title) || card.id,
                column: columnTitle(target.col),
              })(),
            );
          },
        })
      : undefined;

    if (dnd?.ondragover) {
      const inner = dnd.ondragover;
      dnd.ondragover = (e: DragEvent) => { inner(e); stopCardDrag(e); };
    }
    if (dnd?.ondrop) {
      const inner = dnd.ondrop;
      dnd.ondrop = (e: DragEvent) => { inner(e); stopCardDrag(e); };
    }

    const clickable = typeof onCardClick === "function";
    const keyboardMove = draggable && typeof onMove === "function";
    const focusable = clickable || keyboardMove;
    const editing = editingCard() === card.id;
    const attrs: Record<string, unknown> = {
      class: () =>
        cn(
          "sp-kanban-card",
          dragKey() === card.id && "is-dragging",
          clickable && "is-clickable",
        ),
      "data-kanban-card-id": card.id,
      ...(dnd ?? {}),
    };
    if (card.disabled) attrs["aria-disabled"] = "true";
    if (focusable) {
      attrs.tabindex = "0";
      if (clickable) {
        attrs.role = "button";
        attrs.onclick = (event: MouseEvent) => {
          if (Date.now() - lastTouchDragAt < 350) return;
          onCardClick?.(card, col, event);
        };
      }
      attrs.onkeydown = (event: KeyboardEvent) => {
        if (event.target !== event.currentTarget) return;
        if (
          keyboardMove &&
          event.shiftKey &&
          (event.key === "ArrowUp" ||
            event.key === "ArrowDown" ||
            event.key === "ArrowLeft" ||
            event.key === "ArrowRight")
        ) {
          const location = locate(card.id);
          if (!location) return;
          const cols = getColumns();
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            const list = cardsOf(location.col);
            const nextIndex = location.index + (event.key === "ArrowDown" ? 1 : -1);
            if (nextIndex < 0 || nextIndex >= list.length) return;
            event.preventDefault();
            onMove!({
              fromId: card.id,
              toColumnId: location.col.id,
              toIndex: nextIndex,
            });
            announce(
              t("sp.cardMoved", {
                card: childText(card.title) || card.id,
                column: columnTitle(location.col),
              })(),
            );
            return;
          }
          const colIndex = cols.findIndex((c) => c.id === location.col.id);
          const target = cols[colIndex + (event.key === "ArrowRight" ? 1 : -1)];
          if (!target || exceedsWip(target, card.id)) return;
          event.preventDefault();
          onMove!({
            fromId: card.id,
            toColumnId: target.id,
            toIndex: cardsOf(target).length,
          });
          announce(
            t("sp.cardMoved", {
              card: childText(card.title) || card.id,
              column: columnTitle(target),
            })(),
          );
          return;
        }
        if (clickable && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onCardClick?.(card, col, event);
        }
      };
    }

    const avatarNode =
      card.avatar != null && card.avatar !== false
        ? h(
            "span",
            { class: "sp-kanban-card-avatar" },
            isChildArg(card.avatar) ? (card.avatar as Child) : Avatar(card.avatar as AvatarProps),
          )
        : null;

    const stopAction = (event: Event): void => event.stopPropagation();

    const titleNode = editing
      ? h("input", {
          class: "sp-input sp-kanban-card-edit",
          type: "text",
          value: () => editDraft(),
          draggable: false,
          onclick: stopAction,
          onpointerdown: stopAction,
          oninput: (event: Event) => editDraft((event.target as HTMLInputElement).value),
          onkeydown: (event: KeyboardEvent) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitEditCard(card.id);
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancelEditCard();
            }
          },
        })
      : h("span", { class: "sp-kanban-card-title" }, card.title);

    const actionChildren: Element[] = [];
    if ((editable || archivable) && !editing) {
      if (editable) {
        actionChildren.push(
          Button(
            {
              variant: "ghost",
              size: "icon",
              class: "sp-kanban-card-action",
              draggable: false,
              "aria-label": t("sp.editCard"),
              title: t("sp.editCard"),
              onpointerdown: stopAction,
              onclick: (event: MouseEvent) => {
                event.stopPropagation();
                startEditCard(card);
              },
            },
            Icon({ name: "pencil", size: "sm" }),
          ),
          Button(
            {
              variant: "ghost",
              size: "icon",
              class: "sp-kanban-card-action",
              draggable: false,
              "aria-label": t("sp.deleteCard"),
              title: t("sp.deleteCard"),
              onpointerdown: stopAction,
              onclick: (event: MouseEvent) => {
                event.stopPropagation();
                requestDeleteCard(card);
              },
            },
            Icon({ name: "trash-2", size: "sm" }),
          ),
        );
      }
      if (archivable) {
        actionChildren.push(
          Button(
            {
              variant: "ghost",
              size: "icon",
              class: "sp-kanban-card-action",
              draggable: false,
              "aria-label": t("sp.archive"),
              title: t("sp.archive"),
              onpointerdown: stopAction,
              onclick: (event: MouseEvent) => {
                event.stopPropagation();
                archiveCard(card.id);
              },
            },
            Icon({ name: "archive", size: "sm" }),
          ),
        );
      }
    }
    const actionsNode =
      actionChildren.length > 0
        ? h("span", { class: "sp-kanban-card-actions" }, actionChildren)
        : null;

    const hasTitle = card.title != null && card.title !== false;
    const content: Child[] = [];
    if (card.cover) {
      content.push(
        h("div", { class: "sp-kanban-card-cover" }, [
          h("img", { src: card.cover, alt: "", loading: "lazy" }),
        ]),
      );
    }
    if (hasTitle || avatarNode || actionsNode) {
      content.push(
        h("div", { class: "sp-kanban-card-head" }, [avatarNode, titleNode, actionsNode]),
      );
    }
    if (card.description != null && card.description !== false) {
      content.push(h("div", { class: "sp-kanban-card-description" }, card.description));
    }
    if (card.tags && card.tags.length > 0) {
      content.push(h("div", { class: "sp-kanban-card-tags" }, card.tags.map(renderTag)));
    }

    const stats = kanbanChecklistStats(card.checklist);
    const due = parseDueDate(card.dueDate);
    const meta: Child[] = [];
    if (card.priority) {
      meta.push(
        h(
          "span",
          {
            class: "sp-kanban-card-meta-item sp-kanban-card-priority",
            "data-priority": card.priority,
            title: t("sp.priority"),
          },
          priorityLabel(card.priority),
        ),
      );
    }
    if (due) {
      meta.push(
        h(
          "span",
          {
            class: () =>
              cn(
                "sp-kanban-card-meta-item sp-kanban-card-due",
                due.getTime() < Date.now() && "is-overdue",
              ),
            title: t("sp.dueDate"),
          },
          [Icon({ name: "calendar", size: 13 }), formatDate(due)],
        ),
      );
    }
    if (card.assignees && card.assignees.length > 0) {
      meta.push(
        h(
          "span",
          {
            class: "sp-kanban-card-meta-item sp-kanban-card-assignees",
            title: t("sp.assignees"),
          },
          AvatarGroup(
            {},
            ...card.assignees.map((assignee) =>
              Avatar({ ...assignee, size: assignee.size ?? "sm" }),
            ),
          ),
        ),
      );
    }
    if (stats) {
      meta.push(
        h(
          "span",
          {
            class: "sp-kanban-card-meta-item sp-kanban-card-checklist",
            title: t("sp.checklist"),
          },
          [Icon({ name: "list", size: 13 }), `${stats.done}/${stats.total}`],
        ),
      );
    }
    const attachmentCount = kanbanAttachmentsCount(card);
    if (attachmentCount > 0) {
      meta.push(
        h(
          "span",
          {
            class: "sp-kanban-card-meta-item",
            title: t("sp.attachments"),
          },
          [Icon({ name: "paperclip", size: 13 }), String(attachmentCount)],
        ),
      );
    }
    const commentCount = kanbanCommentsCount(card);
    if (commentCount > 0) {
      meta.push(
        h(
          "span",
          {
            class: "sp-kanban-card-meta-item",
            title: t("sp.comments"),
          },
          [COMMENT_SVG(), String(commentCount)],
        ),
      );
    }
    if (meta.length > 0) {
      content.push(h("div", { class: "sp-kanban-card-meta" }, meta));
    }

    if (card.footer != null && card.footer !== false) {
      content.push(h("div", { class: "sp-kanban-card-footer" }, card.footer));
    }

    const el = h("div", attrs, content) as HTMLElement;
    if (draggable && !card.disabled) attachTouchDrag(el, card);
    return el;
  };

  /* ---- columns ------------------------------------------------------------------ */

  const addCardNode = (col: KanbanColumn): Element | null => {
    if (!editable) return null;
    if (addingColumn() === col.id) {
      const stopAction = (event: Event): void => event.stopPropagation();
      return h("div", { class: "sp-kanban-add" }, [
        h("input", {
          class: "sp-input sp-kanban-add-input",
          type: "text",
          placeholder: t("sp.addCard"),
          value: () => addDraft(),
          draggable: false,
          onclick: stopAction,
          onpointerdown: stopAction,
          oninput: (event: Event) => addDraft((event.target as HTMLInputElement).value),
          onkeydown: (event: KeyboardEvent) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitAddCard(col.id);
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancelAddCard();
            }
          },
        }),
        Button(
          {
            variant: "ghost",
            size: "icon",
            draggable: false,
            "aria-label": t("sp.add"),
            title: t("sp.add"),
            onclick: () => commitAddCard(col.id),
          },
          Icon({ name: "check", size: "sm" }),
        ),
        Button(
          {
            variant: "ghost",
            size: "icon",
            draggable: false,
            "aria-label": t("sp.cancel"),
            title: t("sp.cancel"),
            onclick: cancelAddCard,
          },
          Icon({ name: "x", size: "sm" }),
        ),
      ]);
    }
    return Button(
      {
        variant: "ghost",
        size: "sm",
        class: "sp-kanban-add-btn",
        draggable: false,
        onclick: () => startAddCard(col.id),
      },
      [Icon({ name: "plus", size: "sm" }), t("sp.addCard")],
    );
  };

  const columnMenuNode = (col: KanbanColumn): Element | null => {
    if (!editable && !archivable) return null;
    const items: MenuEntry[] = [
      {
        label: t("sp.rename"),
        onSelect: () => startRenameColumn(col),
      },
      {
        label: t("sp.wipLimit"),
        onSelect: () => startEditWip(col),
      },
      {
        label: t("sp.duplicate"),
        onSelect: () => duplicateColumn(col),
      },
      {
        label: t("sp.archiveCards"),
        disabled: activeCards(col).length === 0,
        onSelect: () => archiveCardsInColumn(col.id),
      },
    ];
    if (archivable) {
      items.push({
        label: t("sp.archive"),
        onSelect: () => archiveColumn(col.id),
      });
    }
    items.push("-", {
      label: t("sp.delete"),
      onSelect: () => requestDeleteColumn(col),
    });
    const trigger = Button(
      {
        variant: "ghost",
        size: "icon",
        class: "sp-kanban-col-menu",
        draggable: false,
        "aria-label": t("sp.moreOptions"),
        title: t("sp.moreOptions"),
        onpointerdown: (event: Event) => event.stopPropagation(),
      },
      Icon({ name: "more-horizontal", size: "sm" }),
    );
    return DropdownMenu({
      trigger,
      items,
      align: "end",
      size: "sm",
    });
  };

  const columnNode = (col: KanbanColumn): Element => {
    const isCollapsed = (): boolean => collapsedCols().has(col.id);
    const toggleCollapse = (): void => {
      const next = new Set(collapsedCols());
      if (next.has(col.id)) next.delete(col.id);
      else next.add(col.id);
      collapsedCols(next);
    };
    const totalCards = (): number => activeCards(col).length;

    // The column body is a drop zone for empty columns and gaps below cards;
    // drops there append the card to the end of the column. Column-reorder
    // drags are rejected here so they bubble up to the track.
    const bodyDnd = draggable
      ? createDnd({
          id: col.id,
          canDrag: false,
          canDrop: true,
          canAccept: (from) => !isColDragId(from) && !exceedsWip(col, from),
          onDrop: (move) => {
            if (!onMove) return;
            if (exceedsWip(col, move.fromId)) return;
            onMove({ fromId: move.fromId, toColumnId: col.id, toIndex: cardsOf(col).length });
            announce(
              t("sp.cardMoved", {
                card: move.fromId,
                column: columnTitle(col),
              })(),
            );
          },
        })
      : undefined;

    // Header = drag handle for column reordering; track = drop target (axis x).
    const headerDnd = editable
      ? createDnd({ id: colDragId(col.id), canDrag: true, canDrop: false, onDragChange: (v) => colDragKey(v ? col.id : null) })
      : undefined;
    const trackDnd = editable
      ? createDnd({ id: colDragId(col.id), canDrag: false, canDrop: true, axis: "x", canAccept: isColDragId, onDrop: moveColumn })
      : undefined;

    return h(
      "div",
      {
        class: () =>
          cn(
            "sp-kanban-col",
            readProp(col.class),
            colDragKey() === col.id && "is-dragging",
            isCollapsed() && "is-collapsed",
          ),
        style: () => (col.color ? `background: color-mix(in srgb, ${col.color} 15%, transparent);` : undefined),
        role: "listitem",
        ...(trackDnd ?? {}),
      },
      [
        h("div", { class: "sp-kanban-col-header", ...(headerDnd ?? {}) }, [
          collapsible
            ? Button(
                {
                  variant: "ghost",
                  size: "icon",
                  class: "sp-kanban-col-collapse",
                  draggable: false,
                  "aria-label": () =>
                    t(isCollapsed() ? "sp.expandColumn" : "sp.collapseColumn")(),
                  title: () => t(isCollapsed() ? "sp.expandColumn" : "sp.collapseColumn")(),
                  onclick: toggleCollapse,
                },
                Icon({
                  name: () => (isCollapsed() ? "chevron-right" : "chevron-left"),
                  size: "sm",
                }),
              )
            : null,
          titleNode(col),
          editingWip() === col.id
            ? h("input", {
                class: "sp-input sp-kanban-wip-input",
                type: "number",
                min: "1",
                value: () => wipDraft(),
                draggable: false,
                onpointerdown: (event: Event) => event.stopPropagation(),
                oninput: (event: Event) =>
                  wipDraft((event.target as HTMLInputElement).value),
                onkeydown: (event: KeyboardEvent) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitEditWip(col.id);
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    cancelEditWip();
                  }
                },
              })
            : h(
                "span",
                {
                  class: () =>
                    cn(
                      "sp-kanban-col-count",
                      col.wipLimit != null &&
                        totalCards() === col.wipLimit &&
                        "is-full",
                      col.wipLimit != null &&
                        totalCards() > col.wipLimit &&
                        "is-over",
                    ),
                },
                () => {
                  const total = totalCards();
                  const visible = visibleCards(col).length;
                  if (filterActive() && visible !== total) return `${visible}/${total}`;
                  return col.wipLimit != null ? `${total}/${col.wipLimit}` : String(total);
                },
              ),
          columnMenuNode(col),
          editable
            ? ColorPicker({
                mode: "palette",
                presets: SOFT_PRESETS,
                value: () => col.color ?? NEUTRAL,
                onValueChange: (hex: string) => setColor(col.id, hex),
                class: "sp-kanban-col-color",
                draggable: false,
              })
            : null,
        ]),
        h(
          "div",
          {
            class: "sp-kanban-col-body",
            "data-kanban-column-id": col.id,
            ...(bodyDnd ?? {}),
          },
          () => {
          const visible = visibleCards(col);
          const nodes: Child[] = visible.map((card) => cardNode(card, col));
          if (visible.length === 0) {
            nodes.push(
              h(
                "div",
                { class: "sp-kanban-col-empty" },
                filterActive()
                  ? t("sp.noResults")
                  : t(draggable ? "sp.dropCardHere" : "sp.noCards"),
              ),
            );
          }
          const add = addCardNode(col);
          if (add) nodes.push(add);
          return nodes;
        }),
      ],
    );
  };

  /* ---- board header & toolbar -------------------------------------------------------- */

  const hasTitle = title != null && title !== false;
  const showHeader = hasTitle || editable || archivable;

  const archivedColumns = (): KanbanColumn[] =>
    getColumns().filter((col) => col.archived === true);

  const archivedCards = (): Array<{ card: KanbanCard; col: KanbanColumn }> => {
    const out: Array<{ card: KanbanCard; col: KanbanColumn }> = [];
    for (const col of getColumns()) {
      for (const card of cardsOf(col)) {
        if (card.archived) out.push({ card, col });
      }
    }
    return out;
  };

  const archivedCount = (): number => archivedColumns().length + archivedCards().length;

  const boardHeader = showHeader
    ? h("div", { class: "sp-kanban-board-header" }, [
        hasTitle ? h("span", { class: "sp-kanban-board-title" }, title) : null,
        editable || archivable
          ? h("span", { class: "sp-kanban-board-actions" }, [
              ...(editable
                ? [
                    Button(
                      { variant: "ghost", size: "icon", "aria-label": t("sp.newGroup"), title: t("sp.newGroup"), onclick: addColumn },
                      Icon({ name: "plus", size: "sm" }),
                    ),
                    Button(
                      { variant: "ghost", size: "icon", class: "sp-kanban-bulk-toggle", "aria-label": t("sp.editGroups"), title: t("sp.editGroups"), onclick: toggleBulk },
                      Icon({ name: () => (bulkRename() ? "check" : "pencil"), size: "sm" }),
                    ),
                  ]
                : []),
              ...(archivable
                ? [
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "sp-kanban-archive-toggle",
                        "aria-label": () =>
                          `${t("sp.archive")()} (${archivedCount()})`,
                        title: () => `${t("sp.archive")()} (${archivedCount()})`,
                        onclick: () => showArchive(true),
                      },
                      Icon({ name: "archive", size: "sm" }),
                    ),
                  ]
                : []),
            ])
          : null,
      ])
    : null;

  const toolbarNode =
    searchable || filterable
      ? h("div", { class: "sp-kanban-toolbar" }, [
          searchable
            ? h("input", {
                class: "sp-input sp-kanban-search",
                type: "search",
                placeholder: t("sp.searchCards"),
                value: () => queryState.read(),
                oninput: (event: Event) =>
                  queryState.write((event.target as HTMLInputElement).value),
              })
            : null,
          filterable
            ? filterSelect(
                () => filtersState.read().label ?? "",
                (value) => setFilter("label", value),
                "sp.allLabels",
                () => allLabels().map((label) => ({ value: label, label })),
              )
            : null,
          filterable
            ? filterSelect(
                () => filtersState.read().assignee ?? "",
                (value) => setFilter("assignee", value),
                "sp.allAssignees",
                () => allAssignees().map((assignee) => ({ value: assignee, label: assignee })),
              )
            : null,
          filterable
            ? filterSelect(
                () => filtersState.read().priority ?? "",
                (value) => setFilter("priority", value as KanbanPriority | ""),
                "sp.allPriorities",
                () =>
                  (["low", "medium", "high", "urgent"] as KanbanPriority[]).map((priority) => ({
                    value: priority,
                    label: priorityLabel(priority)(),
                  })),
              )
            : null,
          filterable
            ? filterSelect(
                () => filtersState.read().due ?? "",
                (value) => setFilter("due", value as KanbanDueFilter),
                "sp.anyDue",
                () => [
                  { value: "overdue", label: t("sp.dueOverdue")() },
                  { value: "today", label: t("sp.dueToday")() },
                  { value: "week", label: t("sp.dueWeek")() },
                ],
              )
            : null,
          () =>
            filterActive()
              ? Button(
                  {
                    variant: "ghost",
                    size: "sm",
                    class: "sp-kanban-clear-filters",
                    onclick: clearFilters,
                  },
                  [Icon({ name: "x", size: "sm" }), t("sp.clearFilters")],
                )
              : null,
        ])
      : null;

  const autoScrollOnDrag = (event: DragEvent): void => {
    if (!getCurrentDragId()) return;
    const tracks = event.currentTarget as HTMLElement | null;
    if (tracks) {
      const rect = tracks.getBoundingClientRect();
      const edge = 56;
      if (event.clientX < rect.left + edge) tracks.scrollLeft -= 14;
      else if (event.clientX > rect.right - edge) tracks.scrollLeft += 14;
    }
    if (typeof window !== "undefined") {
      const edge = 56;
      if (event.clientY < edge) window.scrollBy(0, -14);
      else if (event.clientY > window.innerHeight - edge) window.scrollBy(0, 14);
    }
  };

  const tracksEl = h(
    "div",
    {
      class: "sp-kanban-tracks",
      role: "list",
      "aria-roledescription": "kanban",
      "aria-label": t("sp.kanbanBoard"),
      ondragover: autoScrollOnDrag,
    },
    () => {
      const cols = getColumns().filter((col) => !col.archived);
      if (cols.length === 0) {
        return h("div", { class: "sp-kanban-col-empty sp-kanban-board-empty" }, t("sp.noColumns"));
      }
      return cols.map(columnNode);
    },
  );

  const archiveDialog = archivable
    ? Dialog(
        {
          open: () => showArchive(),
          onOpenChange: (open: boolean) => {
            if (!open) showArchive(false);
          },
          title: t("sp.archived"),
          footer: Button(
            {
              variant: "outline",
              size: "sm",
              onclick: () => showArchive(false),
            },
            t("sp.close"),
          ),
        },
        () => {
          const cols = archivedColumns();
          const cards = archivedCards();
          if (cols.length === 0 && cards.length === 0) {
            return h("p", { class: "sp-kanban-detail-empty" }, t("sp.noArchived"));
          }
          return h("div", { class: "sp-kanban-archive" }, [
            ...(cols.length > 0
              ? [
                  h("div", { class: "sp-kanban-archive-section" }, [
                    h("h3", { class: "sp-kanban-detail-label" }, t("sp.columns")),
                    ...cols.map((col) =>
                      h("div", { class: "sp-kanban-archive-row" }, [
                        h(
                          "span",
                          { class: "sp-kanban-archive-name" },
                          col.title ?? col.id,
                        ),
                        Button(
                          {
                            variant: "outline",
                            size: "sm",
                            onclick: () => restoreColumn(col.id),
                          },
                          [Icon({ name: "undo-2", size: "sm" }), t("sp.unarchive")],
                        ),
                      ]),
                    ),
                  ]),
                ]
              : []),
            ...(cards.length > 0
              ? [
                  h("div", { class: "sp-kanban-archive-section" }, [
                    h("h3", { class: "sp-kanban-detail-label" }, t("sp.cards")),
                    ...cards.map(({ card, col }) =>
                      h("div", { class: "sp-kanban-archive-row" }, [
                        h("span", { class: "sp-kanban-archive-name" }, [
                          h("span", { class: "sp-kanban-archive-card-title" }, card.title ?? card.id),
                          h("span", { class: "sp-kanban-archive-col-name" }, col.title ?? col.id),
                        ]),
                        Button(
                          {
                            variant: "outline",
                            size: "sm",
                            onclick: () => restoreCard(card.id),
                          },
                          [Icon({ name: "undo-2", size: "sm" }), t("sp.unarchive")],
                        ),
                      ]),
                    ),
                  ]),
                ]
              : []),
          ]);
        },
      )
    : null;

  const confirmDialog = confirmDelete
    ? Dialog(
        {
          open: () => pendingDelete() !== null,
          onOpenChange: (open: boolean) => {
            if (!open) pendingDelete(null);
          },
          title: t("sp.confirmDelete"),
          description: () => {
            const pending = pendingDelete();
            return pending
              ? t("sp.confirmDeleteNamed", { name: pending.title })()
              : "";
          },
          footer: [
            Button(
              {
                variant: "outline",
                size: "sm",
                onclick: () => pendingDelete(null),
              },
              t("sp.cancel"),
            ),
            Button(
              {
                variant: "error",
                size: "sm",
                onclick: confirmPendingDelete,
              },
              t("sp.delete"),
            ),
          ],
        },
      )
    : null;

  boardRoot = h("div", { ...rest, class: mergeClass("sp-kanban", cls) }, [
    boardHeader,
    toolbarNode,
    tracksEl,
    h(
      "div",
      { class: "sp-kanban-live", "aria-live": "polite", "aria-atomic": "true" },
      () => liveMessage(),
    ),
    archiveDialog,
    confirmDialog,
  ]) as HTMLElement;

  return boardRoot;
}