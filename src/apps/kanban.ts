import { effect, h, signal } from "sigpro";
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
import { Avatar, AvatarGroup } from "../components/avatar.ts";
import type { AvatarProps } from "../components/avatar.ts";
import { Tag } from "../components/tag.ts";
import type { ListTagInput } from "../components/list.ts";
import type { FileItem } from "../components/_file-chip.ts";
import { Button } from "../components/button.ts";
import { Checkbox } from "../components/checkbox.ts";
import { Input, Textarea } from "../components/input.ts";
import { Icon } from "../components/icon.ts";
import { ColorPicker } from "../components/color-picker.ts";
import { DropdownMenu } from "../components/dropdown-menu.ts";
import { Gantt } from "./gantt.ts";
import { Select } from "../components/select.ts";
import { Tooltip } from "../components/tooltip.ts";
import { Winbox } from "../components/winbox.ts";
import { KanbanCardDetail } from "./kanban-card-detail.ts";
import type { MenuEntry } from "../components/menu.ts";

import {
  addKanbanActivity,
  addKanbanCard,
  cardsOf,
  diffKanbanBoards,
  duplicateKanbanCard,
  kanbanAttachmentsCount,
  kanbanBoardsEqual,
  kanbanChecklistStats,
  kanbanCommentsCount,
  kanbanDependsOnCycle,
  kanbanPriorityRank,
  kanbanUserAvatar,
  kanbanUserKey,
  kanbanUserName,
  moveKanbanCard,
  parseKanbanDate as parseDueDate,
  removeKanbanCard,
  sortKanbanCards,
  updateKanbanCard,
} from "./kanban-model.ts";
import type {
  KanbanActivity,
  KanbanAttachment,
  KanbanCard,
  KanbanCardType,
  KanbanChange,
  KanbanChecklist,
  KanbanChecklistItem,
  KanbanChecklistProgress,
  KanbanColumn,
  KanbanComment,
  KanbanDueFilter,
  KanbanFilters,
  KanbanMove,
  KanbanPermissions,
  KanbanPriority,
  KanbanSavePayload,
  KanbanSort,
  KanbanSwimlaneBy,
  KanbanUser,
} from "./kanban-model.ts";

export type {
  KanbanActivity,
  KanbanAttachment,
  KanbanCard,
  KanbanCardType,
  KanbanChange,
  KanbanChecklist,
  KanbanChecklistItem,
  KanbanChecklistProgress,
  KanbanColumn,
  KanbanComment,
  KanbanDueFilter,
  KanbanFilters,
  KanbanMove,
  KanbanPermissions,
  KanbanPriority,
  KanbanSavePayload,
  KanbanSort,
  KanbanSwimlaneBy,
  KanbanUser,
};
export {
  addKanbanActivity,
  addKanbanCard,
  diffKanbanBoards,
  duplicateKanbanCard,
  kanbanAttachmentsCount,
  kanbanBoardsEqual,
  kanbanChecklistStats,
  kanbanCommentsCount,
  kanbanDependsOnCycle,
  kanbanUserAvatar,
  kanbanUserKey,
  kanbanUserName,
  moveKanbanCard,
  removeKanbanCard,
  sortKanbanCards,
  updateKanbanCard,
};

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

const tip = (
  trigger: Element,
  label: Child,
  side: "top" | "bottom" | "left" | "right" = "top",
): Element => Tooltip({ trigger, side }, label);

export type KanbanView = "board" | "gantt";

export interface KanbanProps {
  /** Columns rendered on the board. Replacing it re-renders the board. */
  columns?: PropValue<KanbanColumn[]>;
  /** Board title, shown in the board header (left). */
  title?: Child;
  /** Enables drag-and-drop of cards between and within columns. */
  draggable?: boolean;
  /** Called when a card is dropped at a new position. */
  onMove?: (move: KanbanMove) => void;
  /** Called when a card is activated (click, Enter or Space). */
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
  /** Built-in full card editor dialog (default true when `editable`). Clicking
   * a card or its edit action opens `KanbanCardDetail` wired to the board. */
  cardEditor?: boolean;
  /** Author attached to new comments (and uploads) in the built-in editor. */
  currentUser?: KanbanUser;
  /** Optional list of users for the assignee picker (app-owned; no fetching). */
  users?: PropValue<KanbanUser[]>;
  /** Capability-based permissions derived from the app's roles. */
  permissions?: KanbanPermissions;
  /** Batch edit mode: keeps a baseline, tracks dirty state and shows
   * Save/Discard controls in the board bar. Network calls stay in `onSave`. */
  batch?: boolean;
  /** Called by batch mode with the final columns, baseline and net delta. */
  onSave?: (payload: KanbanSavePayload) => void | Promise<void>;
  /** Optional auto-save (true defaults to ~800 ms debounce; pass ms to tune). */
  autoSave?: boolean | number;
  /** Called when batch dirty state changes. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Called when the user discards batch changes. */
  onDiscard?: () => void;
  /** Called after a card patch is applied by the built-in editor. */
  onCardUpdate?: (cardId: string, patch: Partial<KanbanCard>) => void;
  /** Optional upload handler used by the built-in card editor. */
  onUpload?: (files: File[]) => FileItem[] | Promise<FileItem[]>;
  /** Files dropped onto a column body (editable boards). */
  onFileDrop?: (files: File[], columnId: string) => void;
  /** Add checkboxes to cards and a bulk action bar (move, label, priority,
   * archive, delete). */
  selectable?: boolean;
  /** Show a sort selector in the toolbar (manual, title, priority, due). */
  sortable?: boolean;
  /** Show undo/redo buttons and record board edits in an internal history. */
  undoable?: boolean;
  /** Swimlanes view: group the board into lanes by assignee, priority or label. */
  swimlanes?: PropValue<KanbanSwimlaneBy | "none">;
  onSwimlanesChange?: (by: KanbanSwimlaneBy | "none") => void;
  /** Optional view mode. When provided, a Board/Gantt selector appears in the
   * header; getter = controlled, plain = seed. */
  view?: PropValue<KanbanView>;
  onViewChange?: (view: KanbanView) => void;
  /** Board editing mode: structural column edits, inline card composer, etc. */
  editable?: boolean;
  /** Called with the proposed columns after any structural or card edit. */
  onColumnsChange?: (next: KanbanColumn[]) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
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
    cardEditor,
    currentUser,
    users,
    permissions,
    batch = false,
    onSave,
    autoSave = false,
    onDirtyChange,
    onDiscard,
    onCardUpdate,
    onUpload,
    onFileDrop,
    selectable = false,
    sortable = false,
    undoable = false,
    swimlanes,
    onSwimlanesChange,
    view,
    onViewChange,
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
    kind: "card" | "column" | "selection";
    id: string;
    title: string;
  } | null>(null);
  const showArchive = signal(false);
  const renamingColumn = signal<string | null>(null);
  const renameDraft = signal("");
  const editingWip = signal<string | null>(null);
  const wipDraft = signal("");
  const addDescriptionDraft = signal("");
  const detailCardId = signal<string | null>(null);
  const selection = signal<Set<string>>(new Set());
  const bulkTarget = signal("");
  const bulkLabel = signal("");
  const bulkPriority = signal<KanbanPriority | "">("");
  const sortMode = signal<KanbanSort>("manual");
  const undoStack = signal<KanbanColumn[][]>([]);
  const redoStack = signal<KanbanColumn[][]>([]);
  const batchBaseline = signal<KanbanColumn[]>(getColumns());
  const batchEdited = signal(false);
  const batchSaving = signal(false);
  const batchError = signal<string | null>(null);
  const swimlanesState = useStateValue<KanbanSwimlaneBy | "none">(
    swimlanes,
    "none",
    onSwimlanesChange,
  );
  const showSwimlanes = swimlanes !== undefined;
  const viewState = useStateValue<KanbanView>(view, "board", onViewChange);
  const showViewSwitch = view !== undefined;
  const builtinEditor = cardEditor ?? editable;
  const canMove = draggable && (typeof onMove === "function" || !state.controlled);

  /* ---- permissions --------------------------------------------------------- */

  const evalPerm = (
    rule: boolean | ((...args: any[]) => boolean) | undefined,
    ...args: any[]
  ): boolean => (typeof rule === "function" ? rule(...args) : rule ?? true);
  const permEditCard = (card: KanbanCard, col: KanbanColumn): boolean =>
    evalPerm(permissions?.editCard, card, col);
  const permAddCard = (col: KanbanColumn): boolean =>
    evalPerm(permissions?.addCard, col);
  const permDeleteCard = (card: KanbanCard, col: KanbanColumn): boolean =>
    evalPerm(permissions?.deleteCard, card, col);
  const permMoveCard = (card: KanbanCard, col: KanbanColumn): boolean =>
    canMove && evalPerm(permissions?.moveCard, card, col);
  const permArchiveCard = (card: KanbanCard, col: KanbanColumn): boolean =>
    evalPerm(permissions?.archive, card, col);
  const permBulk = permissions?.bulk ?? true;
  const permManageColumns = permissions?.manageColumns ?? true;
  const permCreateColumn = permissions?.createColumn ?? true;
  const permDeleteColumn = (col: KanbanColumn): boolean =>
    evalPerm(permissions?.deleteColumn, col);
  const selectableEnabled = selectable && permBulk;

  /* ---- batch persistence -------------------------------------------------- */

  const batchDirty = (): boolean =>
    batch && batchEdited() && !kanbanBoardsEqual(batchBaseline(), getColumns());
  const markEdited = (): void => {
    if (!batch) return;
    batchEdited(true);
    batchError(null);
  };

  /* ---- history & edits ---------------------------------------------------- */

  const pushHistory = (): void => {
    if (!undoable) return;
    undoStack([...undoStack(), getColumns()].slice(-50));
    redoStack([]);
  };

  const commit = (next: KanbanColumn[]): void => {
    pushHistory();
    markEdited();
    state.write(next);
  };

  const undo = (): void => {
    const stack = undoStack();
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1]!;
    redoStack([...redoStack(), getColumns()].slice(-50));
    undoStack(stack.slice(0, -1));
    markEdited();
    state.write(prev);
    selection(new Set());
  };

  const redo = (): void => {
    const stack = redoStack();
    if (stack.length === 0) return;
    const next = stack[stack.length - 1]!;
    undoStack([...undoStack(), getColumns()].slice(-50));
    redoStack(stack.slice(0, -1));
    markEdited();
    state.write(next);
    selection(new Set());
  };

  const emitMove = (move: KanbanMove, activityText?: string): void => {
    pushHistory();
    markEdited();
    if (!state.controlled) {
      const activity = activityText
        ? { text: activityText, time: new Date() }
        : undefined;
      state.write(moveKanbanCard(getColumns(), move, activity));
    }
    onMove?.(move);
  };

  const saveBatch = (): void | Promise<void> => {
    if (!batch || batchSaving()) return;
    const savedColumns = getColumns();
    const payload: KanbanSavePayload = {
      columns: savedColumns,
      baseline: batchBaseline(),
      changes: diffKanbanBoards(batchBaseline(), savedColumns),
    };
    const succeeded = (): void => {
      batchBaseline(savedColumns);
      batchEdited(!kanbanBoardsEqual(savedColumns, getColumns()));
      batchError(null);
    };
    const failed = (error: unknown): void => {
      const message =
        error instanceof Error && error.message
          ? error.message
          : typeof error === "string" && error
            ? error
            : t("sp.saveFailed")();
      batchError(message);
    };
    if (typeof onSave !== "function") {
      succeeded();
      return;
    }
    try {
      const result = onSave(payload);
      if (result && typeof (result as Promise<void>).then === "function") {
        batchSaving(true);
        return Promise.resolve(result)
          .then(succeeded)
          .catch(failed)
          .finally(() => batchSaving(false));
      }
      succeeded();
    } catch (error) {
      failed(error);
    }
  };

  const discardBatch = (): void => {
    if (!batch || batchSaving()) return;
    state.write(batchBaseline());
    batchEdited(false);
    batchError(null);
    selection(new Set());
    undoStack([]);
    redoStack([]);
    onDiscard?.();
  };

  const patchCard = (
    cardId: string,
    patch: Partial<KanbanCard>,
  ): void => {
    commit(updateKanbanCard(getColumns(), cardId, patch));
    onCardUpdate?.(cardId, patch);
  };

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
    addDescriptionDraft("");
    requestAnimationFrame(() =>
      boardRoot?.querySelector<HTMLInputElement>(".sp-kanban-add-input")?.focus(),
    );
  };

  const cancelAddCard = (): void => {
    addingColumn(null);
    addDraft("");
    addDescriptionDraft("");
  };

  const commitAddCard = (columnId: string): void => {
    const title = addDraft().trim();
    if (!title) return;
    const description = addDescriptionDraft().trim();
    commit(
      addKanbanCard(getColumns(), columnId, {
        id: uid("sp-kanban-card"),
        title,
        ...(description ? { description } : {}),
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

  const duplicateCard = (cardId: string): void => {
    commit(duplicateKanbanCard(getColumns(), cardId, uid("sp-kanban-card")));
  };

  const openCardDetail = (cardId: string): void => {
    detailCardId(cardId);
  };

  const detailCard = (): KanbanCard | null => {
    const id = detailCardId();
    if (!id) return null;
    for (const col of getColumns()) {
      const found = cardsOf(col).find((card) => card.id === id);
      if (found) return found;
    }
    return null;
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
    else if (pending.kind === "column") deleteColumn(pending.id);
    else {
      const ids = new Set(pending.id.split(","));
      commit(
        getColumns().map((col) => ({
          ...col,
          cards: cardsOf(col).filter((card) => !ids.has(card.id)),
        })),
      );
      clearSelection();
    }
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

  /* ---- selection, bulk actions & sorting ---------------------------------- */

  const existingCardIds = (): Set<string> => {
    const ids = new Set<string>();
    for (const col of getColumns()) {
      for (const card of cardsOf(col)) ids.add(card.id);
    }
    return ids;
  };

  const selectedIds = (): string[] => {
    const ids = existingCardIds();
    return Array.from(selection()).filter((id) => ids.has(id));
  };

  const toggleSelected = (cardId: string, checked?: boolean): void => {
    const next = new Set(selection());
    const on = checked ?? !next.has(cardId);
    if (on) next.add(cardId);
    else next.delete(cardId);
    selection(next);
  };

  const clearSelection = (): void => {
    selection(new Set());
  };

  const selectAll = (): void => {
    const ids = selectedIds();
    const all = Array.from(existingCardIds());
    selection(new Set(ids.length === all.length ? [] : all));
  };

  const selectedBy = (
    rule: (card: KanbanCard, col: KanbanColumn) => boolean,
  ): Set<string> => {
    const selected = new Set(selectedIds());
    const allowed = new Set<string>();
    for (const col of getColumns()) {
      for (const card of cardsOf(col)) {
        if (selected.has(card.id) && rule(card, col)) allowed.add(card.id);
      }
    }
    return allowed;
  };

  const bulkMove = (): void => {
    const targetId = bulkTarget();
    const ids = selectedBy((card, col) =>
      evalPerm(permissions?.moveCard, card, col),
    );
    if (!targetId || ids.size === 0) return;
    const target = getColumns().find((col) => col.id === targetId);
    if (!target) return;
    const moving: KanbanCard[] = [];
    const stripped = getColumns().map((col) => ({
      ...col,
      cards: cardsOf(col).filter((card) => {
        if (!ids.has(card.id)) return true;
        moving.push(card);
        return false;
      }),
    }));
    const next = stripped.map((col) =>
      col.id === targetId ? { ...col, cards: [...cardsOf(col), ...moving] } : col,
    );
    commit(next);
    clearSelection();
  };

  const bulkArchive = (): void => {
    const ids = selectedBy((card, col) => permArchiveCard(card, col));
    if (ids.size === 0) return;
    const next = getColumns().map((col) => ({
      ...col,
      cards: cardsOf(col).map((card) =>
        ids.has(card.id) ? { ...card, archived: true } : card,
      ),
    }));
    commit(next);
    clearSelection();
  };

  const bulkDelete = (): void => {
    const ids = Array.from(selectedBy((card, col) => permDeleteCard(card, col)));
    if (ids.length === 0) return;
    if (confirmDelete) {
      pendingDelete({
        kind: "selection",
        id: ids.join(","),
        title: String(ids.length),
      });
      return;
    }
    const set = new Set(ids);
    commit(
      getColumns().map((col) => ({
        ...col,
        cards: cardsOf(col).filter((card) => !set.has(card.id)),
      })),
    );
    clearSelection();
  };

  const bulkAddLabel = (): void => {
    const label = bulkLabel().trim();
    const ids = selectedBy((card, col) => permEditCard(card, col));
    if (!label || ids.size === 0) return;
    const next = getColumns().map((col) => ({
      ...col,
      cards: cardsOf(col).map((card) => {
        if (!ids.has(card.id)) return card;
        const tags = card.tags ?? [];
        if (tags.some((tag) => tagLabel(tag) === label)) return card;
        return { ...card, tags: [...tags, label] };
      }),
    }));
    commit(next);
    bulkLabel("");
  };

  const bulkSetPriority = (priority: KanbanPriority | ""): void => {
    bulkPriority(priority);
    const ids = selectedBy((card, col) => permEditCard(card, col));
    if (ids.size === 0) return;
    const next = getColumns().map((col) => ({
      ...col,
      cards: cardsOf(col).map((card) =>
        ids.has(card.id)
          ? { ...card, priority: priority || undefined }
          : card,
      ),
    }));
    commit(next);
  };

  const applySort = (mode: KanbanSort): void => {
    sortMode(mode);
    if (mode === "manual") return;
    commit(sortKanbanCards(getColumns(), mode));
  };

  /* ---- swimlanes ----------------------------------------------------------- */

  type Swimlane = { key: string; label: string; match: (card: KanbanCard) => boolean };

  const cardLabels = (card: KanbanCard): string[] =>
    (card.tags ?? []).map(tagLabel).filter(Boolean);

  const swimlaneList = (): Swimlane[] => {
    const by = swimlanesState.read();
    if (by === "none") return [];
    if (by === "assignee") {
      const users = new Map<string, string>();
      for (const col of getColumns()) {
        for (const card of activeCards(col)) {
          for (const assignee of card.assignees ?? []) {
            const key = kanbanUserKey(assignee);
            const name = kanbanUserName(assignee);
            if (key) users.set(key, name || key);
          }
        }
      }
      return [
        ...Array.from(users.entries())
          .sort((a, b) => a[1].localeCompare(b[1]))
          .map(([key, label]) => ({
            key,
            label,
            match: (card: KanbanCard) =>
              (card.assignees ?? []).some(
                (assignee) => kanbanUserKey(assignee) === key,
              ),
          })),
        {
          key: "__unassigned__",
          label: t("sp.unassigned")(),
          match: (card: KanbanCard) => (card.assignees ?? []).length === 0,
        },
      ];
    }
    if (by === "priority") {
      const values: KanbanPriority[] = ["urgent", "high", "medium", "low"];
      return [
        ...values.map((priority) => ({
          key: priority,
          label: priorityLabel(priority)(),
          match: (card: KanbanCard) => card.priority === priority,
        })),
        {
          key: "__none__",
          label: t("sp.noPriority")(),
          match: (card: KanbanCard) => !card.priority,
        },
      ];
    }
    const labels = new Set<string>();
    for (const col of getColumns()) {
      for (const card of activeCards(col)) {
        for (const label of cardLabels(card)) labels.add(label);
      }
    }
    return [
      ...Array.from(labels).sort().map((label) => ({
        key: label,
        label,
        match: (card: KanbanCard) => cardLabels(card).includes(label),
      })),
      {
        key: "__unlabeled__",
        label: t("sp.unlabeled")(),
        match: (card: KanbanCard) => cardLabels(card).length === 0,
      },
    ];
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
      return Input({
        class: "sp-kanban-rename",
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
      return Input({
        class: "sp-kanban-rename sp-kanban-rename-single",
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

  const canMoveCardId = (id: string): boolean => {
    const loc = locate(id);
    if (!loc) return false;
    const card = cardsOf(loc.col).find((c) => c.id === id);
    return !!card && permMoveCard(card, loc.col);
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
        ...(card.assignees ?? []).flatMap((a) => [
          kanbanUserName(a),
          kanbanUserKey(a),
        ]),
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
      const matchesUser = (card.assignees ?? []).some(
        (a) =>
          kanbanUserKey(a) === f.assignee ||
          kanbanUserName(a) === f.assignee ||
          a.text === f.assignee ||
          a.alt === f.assignee,
      );
      if (!matchesUser) return false;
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

  const visibleCards = (
    col: KanbanColumn,
    laneMatch?: (card: KanbanCard) => boolean,
  ): KanbanCard[] =>
    activeCards(col).filter(
      (card) => cardMatches(card) && (!laneMatch || laneMatch(card)),
    );

  const findCardById = (id: string): KanbanCard | undefined => {
    for (const col of getColumns()) {
      const found = cardsOf(col).find((card) => card.id === id);
      if (found) return found;
    }
    return undefined;
  };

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

  const allAssignees = (): Array<{ value: string; label: string }> => {
    const users = new Map<string, string>();
    for (const col of getColumns()) {
      for (const card of activeCards(col)) {
        for (const assignee of card.assignees ?? []) {
          const key = kanbanUserKey(assignee);
          const name = kanbanUserName(assignee);
          if (key) users.set(key, name || key);
        }
      }
    }
    return Array.from(users.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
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
    Select({
      items: () => [{ value: "", label: t(placeholderKey)() }, ...options()],
      value: () => value() || "",
      onValueChange: (next: string) => onChange(next),
      placeholder: t(placeholderKey)(),
      size: "sm",
      class: "sp-kanban-filter",
    });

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
      if (!fromId || !canMove || !target || target.id === fromId) return;
      if (target.kind === "card") {
        const targetLoc = locate(target.id);
        if (!targetLoc || exceedsWip(targetLoc.col, fromId)) return;
        let toIndex = targetLoc.index + (target.position === "after" ? 1 : 0);
        const source = locate(fromId);
        if (source && source.col.id === targetLoc.col.id && source.index < toIndex) {
          toIndex -= 1;
        }
        const message = t("sp.cardMoved", {
          card: childText(card.title) || card.id,
          column: columnTitle(targetLoc.col),
        })();
        emitMove({ fromId, toColumnId: targetLoc.col.id, toIndex }, message);
        announce(message);
      } else {
        const targetCol = getColumns().find((c) => c.id === target.id);
        if (!targetCol || exceedsWip(targetCol, fromId)) return;
        const message = t("sp.cardMoved", {
          card: childText(card.title) || card.id,
          column: columnTitle(targetCol),
        })();
        emitMove(
          {
            fromId,
            toColumnId: targetCol.id,
            toIndex: cardsOf(targetCol).length,
          },
          message,
        );
        announce(message);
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
          canDrag: !card.disabled && permMoveCard(card, col),
          canDrop: true,
          // Reject column-reorder drags, forbidden moves and full WIP columns.
          canAccept: (from) =>
            !isColDragId(from) && !exceedsWip(col, from) && canMoveCardId(from),
          onDragChange: (v) => dragKey(v ? card.id : null),
          onDrop: (move) => {
            if (!canMove) return;
            dragKey(null);
            const target = locate(move.toId);
            if (!target) return;
            if (exceedsWip(target.col, move.fromId)) return;
            let toIndex = move.position === "before" ? target.index : target.index + 1;
            // Same-column moves shift indices once the card is removed.
            const source = locate(move.fromId);
            if (source && source.col.id === target.col.id && source.index < toIndex) toIndex -= 1;
            const message = t("sp.cardMoved", {
              card: childText(card.title) || card.id,
              column: columnTitle(target.col),
            })();
            emitMove(
              { fromId: move.fromId, toColumnId: target.col.id, toIndex },
              message,
            );
            announce(message);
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

    const openOnClick = typeof onCardClick === "function" || (editable && builtinEditor);
    const clickable = openOnClick;
    const keyboardMove = draggable && canMove && permMoveCard(card, col);
    const focusable = clickable || keyboardMove;
    const editing = editingCard() === card.id;
    const attrs: Record<string, unknown> = {
      class: () =>
        cn(
          "sp-kanban-card",
          dragKey() === card.id && "is-dragging",
          clickable && "is-clickable",
          selectableEnabled && selection().has(card.id) && "is-selected",
        ),
      "data-kanban-card-id": card.id,
      ...(card.priority ? { "data-priority": card.priority } : {}),
      ...(dnd ?? {}),
    };
    if (card.disabled) attrs["aria-disabled"] = "true";
    if (focusable) {
      attrs.tabindex = "0";
      if (clickable) {
        attrs.role = "button";
        attrs.onclick = (event: MouseEvent) => {
          if (Date.now() - lastTouchDragAt < 350) return;
          if (onCardClick) onCardClick(card, col, event);
          else openCardDetail(card.id);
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
            const message = t("sp.cardMoved", {
              card: childText(card.title) || card.id,
              column: columnTitle(location.col),
            })();
            emitMove(
              {
                fromId: card.id,
                toColumnId: location.col.id,
                toIndex: nextIndex,
              },
              message,
            );
            announce(message);
            return;
          }
          const colIndex = cols.findIndex((c) => c.id === location.col.id);
          const target = cols[colIndex + (event.key === "ArrowRight" ? 1 : -1)];
          if (!target || exceedsWip(target, card.id)) return;
          event.preventDefault();
          const message = t("sp.cardMoved", {
            card: childText(card.title) || card.id,
            column: columnTitle(target),
          })();
          emitMove(
            {
              fromId: card.id,
              toColumnId: target.id,
              toIndex: cardsOf(target).length,
            },
            message,
          );
          announce(message);
          return;
        }
        if (clickable && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          if (onCardClick) onCardClick(card, col, event);
          else openCardDetail(card.id);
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

    const selectNode = selectableEnabled
      ? h(
          "span",
          { class: "sp-kanban-card-select" },
          Checkbox({
            size: "sm",
            checked: () => selection().has(card.id),
            onCheckedChange: (checked: boolean) => toggleSelected(card.id, checked),
            onclick: stopAction,
            onpointerdown: stopAction,
            draggable: false,
            "aria-label": t("sp.selectCard"),
          }),
        )
      : null;

    const titleNode = editing
      ? Input({
          class: "sp-kanban-card-edit",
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
      if (editable && permEditCard(card, col)) {
        actionChildren.push(
          tip(
            Button(
              {
                variant: "ghost",
                size: "icon",
                class: "sp-kanban-card-action",
                draggable: false,
                "aria-label": t("sp.editCard"),
                onpointerdown: stopAction,
                onclick: (event: MouseEvent) => {
                  event.stopPropagation();
                  if (builtinEditor) openCardDetail(card.id);
                  else startEditCard(card);
                },
              },
              Icon({ name: "pencil", size: "sm" }),
            ),
            t("sp.editCard"),
          ),
          tip(
            Button(
              {
                variant: "ghost",
                size: "icon",
                class: "sp-kanban-card-action",
                draggable: false,
                "aria-label": t("sp.duplicate"),
                onpointerdown: stopAction,
                onclick: (event: MouseEvent) => {
                  event.stopPropagation();
                  duplicateCard(card.id);
                },
              },
              Icon({ name: "copy", size: "sm" }),
            ),
            t("sp.duplicate"),
          ),
        );
      }
      if (editable && permDeleteCard(card, col)) {
        actionChildren.push(
          tip(
            Button(
              {
                variant: "ghost",
                size: "icon",
                class: "sp-kanban-card-action",
                draggable: false,
                "aria-label": t("sp.deleteCard"),
                onpointerdown: stopAction,
                onclick: (event: MouseEvent) => {
                  event.stopPropagation();
                  requestDeleteCard(card);
                },
              },
              Icon({ name: "trash-2", size: "sm", class: "sp-kanban-trash" }),
            ),
            t("sp.deleteCard"),
          ),
        );
      }
      if (archivable && permArchiveCard(card, col)) {
        actionChildren.push(
          tip(
            Button(
              {
                variant: "ghost",
                size: "icon",
                class: "sp-kanban-card-action",
                draggable: false,
                "aria-label": t("sp.archive"),
                onpointerdown: stopAction,
                onclick: (event: MouseEvent) => {
                  event.stopPropagation();
                  archiveCard(card.id);
                },
              },
              Icon({ name: "archive", size: "sm" }),
            ),
            t("sp.archive"),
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
    if (hasTitle || avatarNode || actionsNode || selectNode) {
      content.push(
        h("div", { class: "sp-kanban-card-head" }, [
          selectNode,
          avatarNode,
          titleNode,
          actionsNode,
        ]),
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
    if (card.type && card.type !== "task") {
      const variant =
        card.type === "bug"
          ? "error"
          : card.type === "story"
            ? "success"
            : card.type === "epic"
              ? "info"
              : "outline";
      meta.push(
        tip(
          Tag(
            {
              variant,
              class: "sp-kanban-card-type",
              "data-type": card.type,
            },
            t(`sp.cardType_${card.type}`),
          ),
          t("sp.cardType"),
        ),
      );
    }
    if (card.estimate != null) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: "sp-kanban-card-meta-item sp-kanban-card-estimate",
            },
            `${card.estimate} ${t("sp.points")()}`,
          ),
          t("sp.estimate"),
        ),
      );
    }
    if (card.priority) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: "sp-kanban-card-meta-item sp-kanban-card-priority",
              "data-priority": card.priority,
            },
            priorityLabel(card.priority),
          ),
          t("sp.priority"),
        ),
      );
    }
    if (due) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: () =>
                cn(
                  "sp-kanban-card-meta-item sp-kanban-card-due",
                  due.getTime() < Date.now() && "is-overdue",
                ),
            },
            [Icon({ name: "calendar", size: 13 }), formatDate(due)],
          ),
          t("sp.dueDate"),
        ),
      );
    }
    if (card.assignees && card.assignees.length > 0) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: "sp-kanban-card-meta-item sp-kanban-card-assignees",
            },
            AvatarGroup(
              {},
              ...card.assignees.map((assignee) =>
                Avatar({
                  ...kanbanUserAvatar(assignee),
                  size: assignee.size ?? "sm",
                }),
              ),
            ),
          ),
          t("sp.assignees"),
        ),
      );
    }
    if (stats) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: "sp-kanban-card-meta-item sp-kanban-card-checklist",
            },
            [Icon({ name: "list", size: 13 }), `${stats.done}/${stats.total}`],
          ),
          t("sp.checklist"),
        ),
      );
    }
    const attachmentCount = kanbanAttachmentsCount(card);
    if (attachmentCount > 0) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: "sp-kanban-card-meta-item",
            },
            [Icon({ name: "paperclip", size: 13 }), String(attachmentCount)],
          ),
          t("sp.attachments"),
        ),
      );
    }
    const commentCount = kanbanCommentsCount(card);
    if (commentCount > 0) {
      meta.push(
        tip(
          h(
            "span",
            {
              class: "sp-kanban-card-meta-item",
            },
            [COMMENT_SVG(), String(commentCount)],
          ),
          t("sp.comments"),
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
    if (draggable && !card.disabled && permMoveCard(card, col)) attachTouchDrag(el, card);
    return el;
  };

  /* ---- columns ------------------------------------------------------------------ */

  const addCardNode = (col: KanbanColumn): Element | null => {
    if (!editable || !permAddCard(col)) return null;
    if (addingColumn() === col.id) {
      const stopAction = (event: Event): void => event.stopPropagation();
      return h("div", { class: "sp-kanban-add sp-kanban-add-form" }, [
        h("div", { class: "sp-kanban-add-row" }, [
          Input({
            class: "sp-kanban-add-input",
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
          tip(
            Button(
              {
                variant: "ghost",
                size: "icon",
                draggable: false,
                "aria-label": t("sp.add"),
                onclick: () => commitAddCard(col.id),
              },
              Icon({ name: "check", size: "sm" }),
            ),
            t("sp.add"),
          ),
          tip(
            Button(
              {
                variant: "ghost",
                size: "icon",
                draggable: false,
                "aria-label": t("sp.cancel"),
                onclick: cancelAddCard,
              },
              Icon({ name: "x", size: "sm" }),
            ),
            t("sp.cancel"),
          ),
        ]),
        Textarea({
          class: "sp-kanban-add-desc",
          rows: 2,
          placeholder: t("sp.descriptionOptional"),
          value: () => addDescriptionDraft(),
          draggable: false,
          onclick: stopAction,
          onpointerdown: stopAction,
          oninput: (event: Event) =>
            addDescriptionDraft((event.target as HTMLTextAreaElement).value),
          onkeydown: (event: KeyboardEvent) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              commitAddCard(col.id);
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancelAddCard();
            }
          },
        }),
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
    const items: MenuEntry[] = [];
    if (editable && permManageColumns) {
      items.push(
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
      );
    }
    if (archivable && permManageColumns) {
      items.push({
        label: t("sp.archive"),
        onSelect: () => archiveColumn(col.id),
      });
    }
    if (editable && permDeleteColumn(col)) {
      if (items.length > 0) items.push("-");
      items.push({
        label: t("sp.delete"),
        onSelect: () => requestDeleteColumn(col),
      });
    }
    if (items.length === 0) return null;
    const trigger = h(
      "span",
      { class: "sp-kanban-col-menu-anchor" },
      tip(
        Button(
          {
            variant: "ghost",
            size: "icon",
            class: "sp-kanban-col-menu",
            draggable: false,
            "aria-label": t("sp.moreOptions"),
            onpointerdown: (event: Event) => event.stopPropagation(),
          },
          Icon({ name: "more-horizontal", size: "sm" }),
        ),
        t("sp.moreOptions"),
        "bottom",
      ),
    );
    return DropdownMenu({
      trigger,
      items,
      align: "end",
      size: "sm",
    });
  };

  const columnNode = (
    col: KanbanColumn,
    lane?: { key: string; label: string; match: (card: KanbanCard) => boolean },
  ): Element => {
    const isCollapsed = (): boolean => collapsedCols().has(col.id);
    const toggleCollapse = (): void => {
      const next = new Set(collapsedCols());
      if (next.has(col.id)) next.delete(col.id);
      else next.add(col.id);
      collapsedCols(next);
    };
    const totalCards = (): number =>
      lane ? activeCards(col).filter(lane.match).length : activeCards(col).length;

    // The column body is a drop zone for empty columns and gaps below cards;
    // drops there append the card to the end of the column. Column-reorder
    // drags are rejected here so they bubble up to the track.
    const bodyDnd = draggable || (editable && typeof onFileDrop === "function")
      ? createDnd({
          id: col.id,
          canDrag: false,
          canDrop: true,
          canAccept: (from) =>
            !isColDragId(from) &&
            !exceedsWip(col, from) &&
            canMoveCardId(from) &&
            (!lane || (() => {
              const card = findCardById(from);
              return !card || lane.match(card);
            })()),
          // Dropping on body space replaces the source card DOM before its
          // native dragend can clear the dragging state, so clear it here.
          onDragChange: (v) => {
            if (!v) dragKey(null);
          },
          onDrop: (move) => {
            if (!canMove) return;
            dragKey(null);
            if (exceedsWip(col, move.fromId)) return;
            const message = t("sp.cardMoved", {
              card: childText(findCardById(move.fromId)?.title) || move.fromId,
              column: columnTitle(col),
            })();
            emitMove(
              { fromId: move.fromId, toColumnId: col.id, toIndex: cardsOf(col).length },
              message,
            );
            announce(message);
          },
        })
      : undefined;

    if (bodyDnd && onFileDrop) {
      const innerOver = bodyDnd.ondragover;
      const innerDrop = bodyDnd.ondrop;
      bodyDnd.ondragover = (e: DragEvent) => {
        const files = e.dataTransfer?.files;
        if (files && files.length > 0) {
          if (!permAddCard(col)) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
          return;
        }
        innerOver?.(e);
      };
      bodyDnd.ondrop = (e: DragEvent) => {
        const files = Array.from(e.dataTransfer?.files ?? []);
        if (files.length > 0) {
          if (!permAddCard(col)) return;
          e.preventDefault();
          e.stopPropagation();
          dragKey(null);
          onFileDrop(files, col.id);
          return;
        }
        innerDrop?.(e);
      };
    }

    // Header = drag handle for column reordering; track = drop target (axis x).
    const reorderColumns = editable && permManageColumns;
    const headerDnd = reorderColumns
      ? createDnd({ id: colDragId(col.id), canDrag: true, canDrop: false, onDragChange: (v) => colDragKey(v ? col.id : null) })
      : undefined;
    const trackDnd = reorderColumns
      ? createDnd({
          id: colDragId(col.id),
          canDrag: false,
          canDrop: true,
          axis: "x",
          canAccept: isColDragId,
          onDragChange: (v) => {
            if (!v) colDragKey(null);
          },
          onDrop: (move) => {
            colDragKey(null);
            moveColumn(move);
          },
        })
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
            ? tip(
                Button(
                  {
                    variant: "ghost",
                    size: "icon",
                    class: "sp-kanban-col-collapse",
                    draggable: false,
                    "aria-label": () =>
                      t(isCollapsed() ? "sp.expandColumn" : "sp.collapseColumn")(),
                    onclick: toggleCollapse,
                  },
                  Icon({
                    name: () => (isCollapsed() ? "chevron-right" : "chevron-left"),
                    size: "sm",
                  }),
                ),
                () => t(isCollapsed() ? "sp.expandColumn" : "sp.collapseColumn")(),
              )
            : null,
          titleNode(col),
          editingWip() === col.id
            ? Input({
                class: "sp-kanban-wip-input",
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
          editable && permManageColumns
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
          const visible = visibleCards(col, lane?.match);
          const add = addCardNode(col);
          const nodes: Child[] = add ? [add] : [];
          for (const card of visible) nodes.push(cardNode(card, col));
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
          return nodes;
        }),
      ],
    );
  };

  /* ---- board header & toolbar -------------------------------------------------------- */

  const hasTitle = title != null && title !== false;
  const showHeader = hasTitle || editable || archivable || undoable || batch || showViewSwitch;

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
        editable || archivable || undoable || batch || showViewSwitch
          ? h("span", { class: "sp-kanban-board-actions" }, [
              ...(showViewSwitch
                ? [
                    tip(
                      Select({
                        items: [
                          { value: "board", label: t("sp.viewBoard")() },
                          { value: "gantt", label: t("sp.viewGantt")() },
                        ],
                        value: () => viewState.read(),
                        onValueChange: (value: string) =>
                          viewState.write(value as KanbanView),
                        placeholder: t("sp.view")(),
                        size: "sm",
                        class: "sp-kanban-view-select",
                        "aria-label": t("sp.view"),
                      }),
                      t("sp.view"),
                      "bottom",
                    ),
                  ]
                : []),
              ...(batch
                ? [
                    () => {
                      const dirty = batchDirty();
                      if (!dirty && !batchSaving() && !batchError()) return null;
                      const status = (): string =>
                        batchSaving()
                          ? t("sp.saving")()
                          : batchError()
                            ? batchError()!
                            : t("sp.unsavedChanges")();
                      return h("span", { class: "sp-kanban-save-bar" }, [
                        h(
                          "span",
                          {
                            class: () =>
                              cn(
                                "sp-kanban-save-status",
                                batchError() && !batchSaving() && "is-error",
                              ),
                          },
                          status,
                        ),
                        dirty && !batchSaving()
                          ? Button(
                              {
                                variant: "default",
                                size: "sm",
                                class: "sp-kanban-batch-save",
                                onclick: () => void saveBatch(),
                              },
                              () => t(batchError() ? "sp.retry" : "sp.save")(),
                            )
                          : null,
                        dirty && !batchSaving()
                          ? Button(
                              {
                                variant: "ghost",
                                size: "sm",
                                class: "sp-kanban-batch-discard",
                                onclick: discardBatch,
                              },
                              t("sp.discard"),
                            )
                          : null,
                      ]);
                    },
                  ]
                : []),
              ...(undoable
                ? [
                    tip(
                      Button(
                        {
                          variant: "ghost",
                          size: "icon",
                          class: "sp-kanban-undo",
                          disabled: () => undoStack().length === 0,
                          "aria-label": t("sp.undo"),
                          onclick: undo,
                        },
                        Icon({ name: "undo-2", size: "sm" }),
                      ),
                      t("sp.undo"),
                    ),
                    tip(
                      Button(
                        {
                          variant: "ghost",
                          size: "icon",
                          class: "sp-kanban-redo",
                          disabled: () => redoStack().length === 0,
                          "aria-label": t("sp.redo"),
                          onclick: redo,
                        },
                        Icon({ name: "redo-2", size: "sm" }),
                      ),
                      t("sp.redo"),
                    ),
                  ]
                : []),
              ...(editable
                ? [
                    ...(permCreateColumn
                      ? [
                          tip(
                            Button(
                              {
                                variant: "ghost",
                                size: "icon",
                                "aria-label": t("sp.newGroup"),
                                onclick: addColumn,
                              },
                              Icon({ name: "plus", size: "sm" }),
                            ),
                            t("sp.newGroup"),
                          ),
                        ]
                      : []),
                    ...(permManageColumns
                      ? [
                          tip(
                            Button(
                              {
                                variant: "ghost",
                                size: "icon",
                                class: "sp-kanban-bulk-toggle",
                                "aria-label": t("sp.editGroups"),
                                onclick: toggleBulk,
                              },
                              Icon({ name: () => (bulkRename() ? "check" : "pencil"), size: "sm" }),
                            ),
                            t("sp.editGroups"),
                          ),
                        ]
                      : []),
                  ]
                : []),
              ...(archivable
                ? [
                    tip(
                      Button(
                        {
                          variant: "ghost",
                          size: "icon",
                          class: "sp-kanban-archive-toggle",
                          "aria-label": () =>
                            `${t("sp.archive")()} (${archivedCount()})`,
                          onclick: () => showArchive(true),
                        },
                        Icon({ name: "archive", size: "sm" }),
                      ),
                      () => `${t("sp.archive")()} (${archivedCount()})`,
                    ),
                  ]
                : []),
            ])
          : null,
      ])
    : null;

  const toolbarNode =
    searchable || filterable || sortable || showSwimlanes || selectableEnabled
      ? h("div", { class: "sp-kanban-toolbar" }, [
          searchable
            ? Input({
                class: "sp-kanban-search",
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
                () => allAssignees(),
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
          sortable
            ? tip(
                Select({
                  items: [
                    { value: "manual", label: t("sp.sortManual")() },
                    { value: "title", label: t("sp.sortTitle")() },
                    { value: "priority", label: t("sp.sortPriority")() },
                    { value: "due", label: t("sp.sortDue")() },
                  ],
                  value: () => sortMode(),
                  onValueChange: (value: string) => applySort(value as KanbanSort),
                  placeholder: t("sp.sortManual")(),
                  size: "sm",
                  class: "sp-kanban-filter sp-kanban-sort",
                  "aria-label": t("sp.sortCards"),
                }),
                t("sp.sortCards"),
                "bottom",
              )
            : null,
          showSwimlanes
            ? tip(
                Select({
                  items: [
                    { value: "none", label: t("sp.noSwimlanes")() },
                    { value: "assignee", label: t("sp.swimlaneAssignee")() },
                    { value: "priority", label: t("sp.swimlanePriority")() },
                    { value: "label", label: t("sp.swimlaneLabel")() },
                  ],
                  value: () => swimlanesState.read(),
                  onValueChange: (value: string) =>
                    swimlanesState.write(value as KanbanSwimlaneBy | "none"),
                  placeholder: t("sp.noSwimlanes")(),
                  size: "sm",
                  class: "sp-kanban-filter sp-kanban-swimlane-select",
                  "aria-label": t("sp.swimlanes"),
                }),
                t("sp.swimlanes"),
                "bottom",
              )
            : null,
          selectableEnabled
            ? Button(
                {
                  variant: "ghost",
                  size: "sm",
                  class: "sp-kanban-select-all",
                  onclick: selectAll,
                },
                () => {
                  const all = existingCardIds().size;
                  return selectedIds().length === all && all > 0
                    ? t("sp.clearSelection")()
                    : t("sp.selectAll")();
                },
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

  const selectionBar = selectableEnabled
    ? h("div", { class: "sp-kanban-selection-bar" }, () => {
        const ids = selectedIds();
        if (ids.length === 0) return null;
        return [
          h(
            "span",
            { class: "sp-kanban-selection-count" },
            t("sp.selectedCount", { rows: ids.length }),
          ),
          tip(
            Select({
              items: () =>
                getColumns()
                  .filter((col) => !col.archived)
                  .map((col) => ({
                    value: col.id,
                    label: childText(col.title) || col.id,
                  })),
              value: () => bulkTarget() || null,
              onValueChange: (value: string) => bulkTarget(value),
              placeholder: t("sp.moveTo")(),
              size: "sm",
              class: "sp-kanban-bulk-target",
              "aria-label": t("sp.moveTo"),
            }),
            t("sp.moveTo"),
            "bottom",
          ),
          Button(
            { variant: "outline", size: "sm", class: "sp-kanban-bulk-move", onclick: bulkMove },
            t("sp.moveSelected"),
          ),
          Input({
            class: "sp-kanban-bulk-label",
            type: "text",
            placeholder: t("sp.addLabel"),
            value: () => bulkLabel(),
            oninput: (event: Event) =>
              bulkLabel((event.target as HTMLInputElement).value),
            onkeydown: (event: KeyboardEvent) => {
              if (event.key === "Enter") {
                event.preventDefault();
                bulkAddLabel();
              }
            },
          }),
          Button(
            { variant: "ghost", size: "sm", onclick: bulkAddLabel },
            t("sp.addLabel"),
          ),
          tip(
            Select({
              items: (["low", "medium", "high", "urgent"] as KanbanPriority[]).map(
                (priority) => ({
                  value: priority,
                  label: priorityLabel(priority)(),
                }),
              ),
              value: () => bulkPriority(),
              onValueChange: (value: string) => {
                bulkSetPriority(value as KanbanPriority);
                bulkPriority("");
              },
              placeholder: t("sp.setPriority")(),
              size: "sm",
              class: "sp-kanban-bulk-priority",
              "aria-label": t("sp.setPriority"),
            }),
            t("sp.setPriority"),
            "bottom",
          ),
          ...(archivable
            ? [Button({ variant: "ghost", size: "sm", onclick: bulkArchive }, t("sp.archive"))]
            : []),
          Button(
            { variant: "error", size: "sm", onclick: bulkDelete },
            t("sp.delete"),
          ),
          Button(
            { variant: "ghost", size: "sm", onclick: clearSelection },
            t("sp.cancel"),
          ),
        ];
      })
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
      class: () =>
        cn("sp-kanban-tracks", showSwimlanes && "sp-kanban-tracks--swimlanes"),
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
      const lanes = swimlaneList();
      if (lanes.length === 0) return cols.map((col) => columnNode(col));
      return h(
        "div",
        { class: "sp-kanban-swimlanes" },
        lanes.map((lane) =>
          h("section", { class: "sp-kanban-swimlane", "data-swimlane": lane.key }, [
            h("div", { class: "sp-kanban-swimlane-head" }, lane.label),
            h(
              "div",
              { class: "sp-kanban-swimlane-cols" },
              cols.map((col) => columnNode(col, lane)),
            ),
          ]),
        ),
      );
    },
  );

  const detailDialog = builtinEditor
    ? KanbanCardDetail({
        card: detailCard,
        open: () => detailCardId() !== null && detailCard() !== null,
        onOpenChange: (open: boolean) => {
          if (!open) detailCardId(null);
        },
        currentUser,
        users,
        cards: () => getColumns().flatMap((col) => cardsOf(col)),
        onUpload,
        confirmDelete,
        editable: () => {
          const card = detailCard();
          if (!card) return false;
          const loc = locate(card.id);
          return !!loc && permEditCard(card, loc.col);
        },
        canDelete: () => {
          const card = detailCard();
          if (!card) return false;
          const loc = locate(card.id);
          return !!loc && permDeleteCard(card, loc.col);
        },
        canComment: permissions?.comments ?? true,
        onUpdate: (patch) => {
          const id = detailCardId();
          if (!id) return;
          const loc = locate(id);
          const card = loc ? cardsOf(loc.col).find((c) => c.id === id) : undefined;
          if (!loc || !card || !permEditCard(card, loc.col)) return;
          patchCard(id, patch);
        },
        onDelete: () => {
          const id = detailCardId();
          if (!id) return;
          const loc = locate(id);
          const card = loc ? cardsOf(loc.col).find((c) => c.id === id) : undefined;
          if (!loc || !card || !permDeleteCard(card, loc.col)) return;
          commit(removeKanbanCard(getColumns(), id));
          detailCardId(null);
        },
      })
    : null;

  const archiveDialog = archivable
    ? Winbox(
        {
          open: () => showArchive(),
          onOpenChange: (open: boolean) => {
            if (!open) showArchive(false);
          },
          title: t("sp.archived"),
          defaultSize: { width: 460, height: 420 },
          minWidth: 300,
          minHeight: 200,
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
                        permManageColumns
                          ? Button(
                              {
                                variant: "outline",
                                size: "sm",
                                onclick: () => restoreColumn(col.id),
                              },
                              [Icon({ name: "undo-2", size: "sm" }), t("sp.unarchive")],
                            )
                          : null,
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
                        permArchiveCard(card, col)
                          ? Button(
                              {
                                variant: "outline",
                                size: "sm",
                                onclick: () => restoreCard(card.id),
                              },
                              [Icon({ name: "undo-2", size: "sm" }), t("sp.unarchive")],
                            )
                          : null,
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
    ? Winbox(
        {
          open: () => pendingDelete() !== null,
          onOpenChange: (open: boolean) => {
            if (!open) pendingDelete(null);
          },
          title: t("sp.confirmDelete"),
          defaultSize: { width: 380, height: 190 },
          minWidth: 280,
          minHeight: 150,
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
        () => {
          const pending = pendingDelete();
          return pending
            ? h(
                "p",
                { class: "sp-kanban-confirm-text" },
                t("sp.confirmDeleteNamed", { name: pending.title })(),
              )
            : null;
        },
      )
    : null;

  const boardView = h(
    "div",
    {
      class: "sp-kanban-board-view",
      hidden: () => viewState.read() === "gantt",
    },
    [toolbarNode, selectionBar, tracksEl],
  );

  const ganttView = h(
    "div",
    {
      class: "sp-kanban-gantt-view",
      hidden: () => viewState.read() !== "gantt",
    },
    [
      Gantt({
        columns: () => getColumns(),
        editable,
        permissions,
        onColumnsChange: (next) => commit(next),
        onCardUpdate: (cardId, patch) => onCardUpdate?.(cardId, patch),
        onCardClick: (card, col, event) => {
          if (onCardClick) onCardClick(card, col, event);
          else if (builtinEditor && editable) openCardDetail(card.id);
        },
      }),
    ],
  );

  boardRoot = h("div", { ...rest, class: mergeClass("sp-kanban", cls) }, [
    boardHeader,
    boardView,
    ganttView,
    h(
      "div",
      { class: "sp-kanban-live", "aria-live": "polite", "aria-atomic": "true" },
      () => liveMessage(),
    ),
    archiveDialog,
    confirmDialog,
    detailDialog,
  ]) as HTMLElement;

  /* ---- batch reactive wiring (baseline, autosave, unload guard) ----------- */

  const stopBaselineSync = effect(() => {
    if (!batch) return;
    const cols = getColumns();
    if (!batchEdited()) batchBaseline(cols);
  });

  let lastReportedDirty = false;
  const stopDirtyReport = effect(() => {
    if (!batch) return;
    const dirty = batchDirty();
    if (dirty === lastReportedDirty) return;
    lastReportedDirty = dirty;
    onDirtyChange?.(dirty);
  });

  let autoTimer: ReturnType<typeof setTimeout> | undefined;
  const stopAutoSave = effect(() => {
    if (!batch || !autoSave) return;
    if (!batchDirty() || batchSaving()) return;
    const delay = typeof autoSave === "number" ? autoSave : 800;
    autoTimer = setTimeout(() => {
      autoTimer = undefined;
      void saveBatch();
    }, delay);
    return () => {
      if (autoTimer != null) {
        clearTimeout(autoTimer);
        autoTimer = undefined;
      }
    };
  });

  const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
    if (!batchDirty()) return;
    event.preventDefault();
    event.returnValue = "";
  };
  const stopUnloadGuard = effect(() => {
    if (!batch || typeof window === "undefined") return;
    if (!batchDirty()) return;
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  });

  onCleanup(boardRoot, () => {
    dragKey(null);
    colDragKey(null);
    removeTouchGhost();
    clearDropMarks();
    stopBaselineSync();
    stopDirtyReport();
    stopAutoSave();
    stopUnloadGuard();
    if (autoTimer != null) clearTimeout(autoTimer);
  });

  return boardRoot;
}