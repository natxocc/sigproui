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

export function setDragId(e: DragEvent, id: string): void {
  e.dataTransfer?.setData(MIME, id);
  e.dataTransfer?.setData("text/plain", id);
  if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
}

export function getDragId(e: DragEvent): string {
  return e.dataTransfer?.getData(MIME) || e.dataTransfer?.getData("text/plain") || "";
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
