import { h, signal } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { createDnd, reorderById, getCurrentDragId } from "../core/dnd.ts";
import type { DragMove } from "../core/dnd.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";
import { t } from "../lang/index.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Tag } from "./tag.ts";
import type { ListTagInput } from "./list.ts";
import { Button } from "./button.ts";
import { Icon } from "./icon.ts";
import { ColorPicker } from "./color-picker.ts";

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
  /** Extra content at the bottom of the card (actions, progress…). */
  footer?: Child;
  disabled?: boolean;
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
  const { columns, title, draggable = false, editable = false, onMove, onColumnsChange, class: cls, ...rest } = props;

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

  /* ---- column header --------------------------------------------------------- */

  const titleNode = (col: KanbanColumn): Child => {
    if (!bulkRename()) return h("span", { class: "sp-kanban-col-title" }, col.title ?? "");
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

  const cardNode = (card: KanbanCard): Element => {
    const dnd = draggable
      ? createDnd({
          id: card.id,
          canDrag: !card.disabled,
          canDrop: true,
          // Reject column-reorder drags so they bubble to the track instead.
          canAccept: (from) => !isColDragId(from),
          onDragChange: (v) => dragKey(v ? card.id : null),
          onDrop: (move) => {
            if (!onMove) return;
            const target = locate(move.toId);
            if (!target) return;
            let toIndex = move.position === "before" ? target.index : target.index + 1;
            // Same-column moves shift indices once the card is removed.
            const source = locate(move.fromId);
            if (source && source.col.id === target.col.id && source.index < toIndex) toIndex -= 1;
            onMove({ fromId: move.fromId, toColumnId: target.col.id, toIndex });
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

    const attrs: Record<string, unknown> = {
      class: () => cn("sp-kanban-card", dragKey() === card.id && "is-dragging"),
      ...(dnd ?? {}),
    };
    if (card.disabled) attrs["aria-disabled"] = "true";

    const avatarNode =
      card.avatar != null && card.avatar !== false
        ? h(
            "span",
            { class: "sp-kanban-card-avatar" },
            isChildArg(card.avatar) ? (card.avatar as Child) : Avatar(card.avatar as AvatarProps),
          )
        : null;

    const hasTitle = card.title != null && card.title !== false;
    const content: Child[] = [];
    if (hasTitle || avatarNode) {
      content.push(
        h("div", { class: "sp-kanban-card-head" }, [
          avatarNode,
          hasTitle ? h("span", { class: "sp-kanban-card-title" }, card.title) : null,
        ]),
      );
    }
    if (card.description != null && card.description !== false) {
      content.push(h("div", { class: "sp-kanban-card-description" }, card.description));
    }
    if (card.tags && card.tags.length > 0) {
      content.push(h("div", { class: "sp-kanban-card-tags" }, card.tags.map(renderTag)));
    }
    if (card.footer != null && card.footer !== false) {
      content.push(h("div", { class: "sp-kanban-card-footer" }, card.footer));
    }

    return h("div", attrs, content);
  };

  /* ---- columns ------------------------------------------------------------------ */

  const columnNode = (col: KanbanColumn): Element => {
    // The column body is a drop zone for empty columns and gaps below cards;
    // drops there append the card to the end of the column. Column-reorder
    // drags are rejected here so they bubble up to the track.
    const bodyDnd = draggable
      ? createDnd({
          id: col.id,
          canDrag: false,
          canDrop: true,
          canAccept: (from) => !isColDragId(from),
          onDrop: (move) => {
            if (!onMove) return;
            onMove({ fromId: move.fromId, toColumnId: col.id, toIndex: cardsOf(col).length });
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
        class: () => cn("sp-kanban-col", readProp(col.class), colDragKey() === col.id && "is-dragging"),
        style: () => (col.color ? `background: color-mix(in srgb, ${col.color} 15%, transparent);` : undefined),
        ...(trackDnd ?? {}),
      },
      [
        h("div", { class: "sp-kanban-col-header", ...(headerDnd ?? {}) }, [
          titleNode(col),
          h("span", { class: "sp-kanban-col-count" }, () => String(cardsOf(col).length)),
          editable
            ? Button(
                { variant: "ghost", size: "icon", draggable: false, "aria-label": t("sp.delete"), title: t("sp.delete"), onclick: () => deleteColumn(col.id) },
                Icon({ name: "trash-2", size: "sm" }),
              )
            : null,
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
        h("div", { class: "sp-kanban-col-body", ...(bodyDnd ?? {}) }, () => cardsOf(col).map(cardNode)),
      ],
    );
  };

  /* ---- board header ---------------------------------------------------------------- */

  const hasTitle = title != null && title !== false;
  const showHeader = hasTitle || editable;

  const boardHeader = showHeader
    ? h("div", { class: "sp-kanban-board-header" }, [
        hasTitle ? h("span", { class: "sp-kanban-board-title" }, title) : null,
        editable
          ? h("span", { class: "sp-kanban-board-actions" }, [
              Button(
                { variant: "ghost", size: "icon", "aria-label": t("sp.newGroup"), title: t("sp.newGroup"), onclick: addColumn },
                Icon({ name: "plus", size: "sm" }),
              ),
              Button(
                { variant: "ghost", size: "icon", class: "sp-kanban-bulk-toggle", "aria-label": t("sp.editGroups"), title: t("sp.editGroups"), onclick: toggleBulk },
                Icon({ name: () => (bulkRename() ? "check" : "pencil"), size: "sm" }),
              ),
            ])
          : null,
      ])
    : null;

  boardRoot = h("div", { ...rest, class: mergeClass("sp-kanban", cls) }, [
    boardHeader,
    h("div", { class: "sp-kanban-tracks" }, () => getColumns().map(columnNode)),
  ]) as HTMLElement;

  return boardRoot;
}