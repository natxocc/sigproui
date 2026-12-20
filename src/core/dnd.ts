/**
 * Small drag-and-drop helpers shared by Tree, List and other reorderable
 * components. Uses native HTML5 DnD (desktop) with explicit position
 * calculation so rows/nodes can show before/after/inside targets.
 */

export type DropPosition = "before" | "after" | "inside";

export interface DragMove {
  /** Dragged item id. */
  fromId: string;
  /** Drop target item id. */
  toId: string;
  /** Where to place the dragged item relative to the target. */
  position: DropPosition;
}

/** Compute drop position from pointer Y within an element. */
export function dropPosition(
  e: DragEvent,
  el: Element,
  allowInside = false,
): DropPosition {
  const r = el.getBoundingClientRect();
  const y = e.clientY - r.top;
  const h = Math.max(r.height, 1);
  if (allowInside) {
    if (y < h * 0.25) return "before";
    if (y > h * 0.75) return "after";
    return "inside";
  }
  return y < h / 2 ? "before" : "after";
}

const MIME = "text/x-sigproui-id";
let currentDragId: string | null = null;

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

export function clearDropMarks(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>("[data-drop]").forEach((el) => {
    el.removeAttribute("data-drop");
  });
}

export function markDrop(el: HTMLElement, position: DropPosition | null): void {
  if (position) el.dataset.drop = position;
  else el.removeAttribute("data-drop");
}

export function isDescendantId(
  items: Array<{ id: string; children?: any[] }>,
  parentId: string,
  maybeDescendantId: string,
): boolean {
  const walk = (nodes: Array<{ id: string; children?: any[] }>, inside: boolean): boolean => {
    for (const n of nodes) {
      const hit = inside || n.id === parentId;
      if (hit && n.id === maybeDescendantId) return true;
      if (n.children?.length && walk(n.children, hit)) return true;
    }
    return false;
  };
  // find parent, then see if maybeDescendantId is within it
  const find = (nodes: Array<{ id: string; children?: any[] }>): any | null => {
    for (const n of nodes) {
      if (n.id === parentId) return n;
      const found = n.children?.length ? find(n.children) : null;
      if (found) return found;
    }
    return null;
  };
  const parent = find(items);
  if (!parent) return false;
  const contains = (n: any): boolean => {
    if (n.id === maybeDescendantId) return true;
    return (n.children ?? []).some(contains);
  };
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

export interface TreeNodeLike {
  id: string;
  children?: TreeNodeLike[];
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

/** Reorder a flat list by ids using a DragMove (before/after). */
export function reorderById<T extends { id: string }>(list: T[], move: DragMove): T[] {
  const from = list.findIndex((x) => x.id === move.fromId);
  const toBase = list.findIndex((x) => x.id === move.toId);
  if (from < 0 || toBase < 0 || from === toBase) return list;
  let to = move.position === "before" ? toBase : toBase + 1;
  if (from < to) to -= 1;
  return reorder(list, from, to);
}
