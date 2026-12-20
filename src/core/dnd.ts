/**
 * Small native HTML5 drag-and-drop helpers shared by Drag, Tree, List.
 * Desktop-native (no pointer listeners/timers). Lightweight by design.
 */

export type DropPosition = "before" | "after" | "inside";

export interface DragMove {
  /** Dragged item id. */
  fromId: string;
  /** Drop target item id. */
  toId: string;
  /** Where to place the dragged item relative to the target.
   *  "inside" nests the item in the target node's children. */
  position: DropPosition;
}

export interface TreeNodeLike {
  id: string;
  children?: TreeNodeLike[];
}

const MIME = "text/x-sigproui-id";
let currentDragId: string | null = null;
let lastMarked: HTMLElement | null = null;

export function getCurrentDragId(): string | null {
  return currentDragId;
}

export function setDragId(e: DragEvent, id: string): void {
  currentDragId = id;
  try { e.dataTransfer?.setData(MIME, id); } catch {}
  try { e.dataTransfer?.setData("text/plain", id); } catch {}
  if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
}

export function getDragId(e: DragEvent): string {
  try {
    const v = e.dataTransfer?.getData(MIME) || e.dataTransfer?.getData("text/plain");
    if (v) return v;
  } catch {}
  return currentDragId || "";
}

export function clearDragId(): void {
  currentDragId = null;
}

export function markDrop(el: HTMLElement | null, position: DropPosition | null): void {
  if (lastMarked && lastMarked !== el) lastMarked.removeAttribute("data-drop");
  lastMarked = position && el ? el : null;
  if (el) {
    if (position) el.dataset.drop = position;
    else el.removeAttribute("data-drop");
  }
}

export function clearDropMarks(_root?: ParentNode): void {
  if (lastMarked) {
    lastMarked.removeAttribute("data-drop");
    lastMarked = null;
  }
}

/** Compute drop position from the pointer within an element. Axis "y" (default)
 * uses vertical halves; axis "x" splits horizontally (row/board reordering). */
export function dropPosition(
  e: DragEvent,
  el: Element,
  allowInside = false,
  axis: "x" | "y" = "y",
): DropPosition {
  const r = el.getBoundingClientRect();
  if (axis === "x") {
    const x = e.clientX - r.left;
    return x < Math.max(r.width, 1) / 2 ? "before" : "after";
  }
  const y = e.clientY - r.top;
  const h = Math.max(r.height, 1);
  if (allowInside) {
    if (y < h * 0.25) return "before";
    if (y > h * 0.75) return "after";
    return "inside";
  }
  return y < h / 2 ? "before" : "after";
}

export function isDescendantId(
  items: Array<{ id: string; children?: any[] }>,
  parentId: string,
  maybeDescendantId: string,
): boolean {
  const find = (nodes: Array<{ id: string; children?: any[] }>): any | null => {
    for (const n of nodes) {
      if (n.id === parentId) return n;
      const found = n.children?.length ? find(n.children) : null;
      if (found) return found;
    }
    return null;
  };
  const contains = (n: any): boolean =>
    n.id === maybeDescendantId || (n.children ?? []).some(contains);
  const parent = find(items);
  if (!parent) return false;
  return (parent.children ?? []).some(contains);
}

/** Reorder a flat list by index. Returns a new array. */
export function reorder<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = list.slice();
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return list;
  next.splice(to, 0, moved);
  return next;
}

/** Reorder a flat list by ids using a DragMove (before/after). */
export function reorderById<T extends { id: string }>(list: T[], move: DragMove): T[] {
  const from = list.findIndex((x) => x.id === move.fromId);
  const toBase = list.findIndex((x) => x.id === move.toId);
  if (from < 0 || toBase < 0 || from === toBase) return list;
  let to = move.position === "before" ? toBase : toBase + 1;
  if (from < to) to -= 1;
  return reorder(list, from, to);
}

const cloneTreeNodes = <T extends TreeNodeLike>(nodes: T[]): T[] =>
  nodes.map((n) => ({ ...n, children: n.children ? cloneTreeNodes(n.children as T[]) : undefined }));

const removeTreeNode = <T extends TreeNodeLike>(nodes: T[], id: string): T | null => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i]!.id === id) return nodes.splice(i, 1)[0] ?? null;
    const kids = nodes[i]!.children as T[] | undefined;
    if (kids?.length) {
      const found = removeTreeNode(kids, id);
      if (found) return found;
    }
  }
  return null;
};

const insertTreeNode = <T extends TreeNodeLike>(nodes: T[], toId: string, pos: DropPosition, node: T): boolean => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i]!.id === toId) {
      if (pos === "inside") {
        const kids = ((nodes[i]!.children as T[] | undefined) ?? []).slice();
        kids.push(node);
        (nodes[i] as T).children = kids as T[];
      } else {
        nodes.splice(pos === "before" ? i : i + 1, 0, node);
      }
      return true;
    }
    const kids = nodes[i]!.children as T[] | undefined;
    if (kids?.length && insertTreeNode(kids, toId, pos, node)) return true;
  }
  return false;
};

/** Apply a DragMove to a nested tree. Returns a new tree (original untouched). */
export function moveTreeItem<T extends TreeNodeLike>(items: T[], move: DragMove): T[] {
  if (move.fromId === move.toId) return items;
  const next = cloneTreeNodes(items);
  const node = removeTreeNode(next, move.fromId);
  if (!node) return items;
  if (!insertTreeNode(next, move.toId, move.position, node)) return items;
  return next;
}

export interface DndHandlers {
  draggable: "true";
  ondragstart: (e: DragEvent) => void;
  ondragend: (e: DragEvent) => void;
  ondragover: (e: DragEvent) => void;
  ondragleave: (e: DragEvent) => void;
  ondrop: (e: DragEvent) => void;
}

export interface DndOptions {
  /** Id of this item. */
  id: string;
  /** Whether this item can be dragged. */
  canDrag?: boolean;
  /** Whether this item accepts drops. */
  canDrop?: boolean;
  /** Allow inside drop position. */
  acceptInside?: boolean;
  /** Axis used to compute before/after on drop targets (default "y"). */
  axis?: "x" | "y";
  /** Called when drag starts/ends (for visual state). */
  onDragChange?: (dragging: boolean) => void;
  /** Validate drop (e.g. block descendant). Return false to reject. */
  canAccept?: (fromId: string, toId: string) => boolean;
  /** Called on valid drop. */
  onDrop?: (move: DragMove) => void;
}

/** Create DOM DnD handlers for one item. Reuse this in any component. */
export function createDnd(opts: DndOptions): Partial<DndHandlers> {
  const {
    id,
    canDrag = true,
    canDrop = true,
    acceptInside = false,
    axis = "y",
    onDragChange,
    canAccept,
    onDrop,
  } = opts;

  const handlers: Partial<DndHandlers> = {};

  if (canDrag) {
    handlers.draggable = "true";
    handlers.ondragstart = (e: DragEvent) => {
      setDragId(e, id);
      onDragChange?.(true);
    };
    handlers.ondragend = () => {
      clearDragId();
      clearDropMarks();
      onDragChange?.(false);
    };
  }

  if (canDrop) {
    handlers.ondragover = (e: DragEvent) => {
      const from = getDragId(e);
      if (!from || from === id) return;
      if (canAccept && !canAccept(from, id)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      markDrop(e.currentTarget as HTMLElement, dropPosition(e, e.currentTarget as Element, acceptInside, axis));
    };
    handlers.ondragleave = (e: DragEvent) => {
      const next = e.relatedTarget as Node | null;
      const el = e.currentTarget as HTMLElement;
      if (next && el.contains(next)) return;
      if (lastMarked === el) markDrop(null, null);
    };
    handlers.ondrop = (e: DragEvent) => {
      e.preventDefault();
      const from = getDragId(e);
      const el = e.currentTarget as HTMLElement;
      const pos = dropPosition(e, el, acceptInside, axis);
      clearDropMarks();
      clearDragId();
      onDragChange?.(false);
      if (!from || from === id) return;
      if (canAccept && !canAccept(from, id)) return;
      onDrop?.({ fromId: from, toId: id, position: pos });
    };
  }

  return handlers;
}
