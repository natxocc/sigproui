import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { clearDragId, clearDropMarks, dropPosition, getDragId, markDrop, setDragId } from "../core/dnd.ts";
import type { DragMove, DropPosition } from "../core/dnd.ts";

export interface DragProps {
  /** Id of this draggable/droppable item. */
  id: string;
  /** Enables dragging. Default true. */
  draggable?: boolean;
  /** Enables dropping on this item. Default false. */
  droppable?: boolean;
  /** Allow dropping inside this item (tree branches). Default false. */
  acceptInside?: boolean;
  disabled?: boolean;
  onDrop?: (move: DragMove) => void;
  class?: PropValue<string>;
  children?: Child;
  [key: string]: unknown;
}

/**
 * Drag — small wrapper that makes its content draggable and/or a drop target.
 * Uses the same native DnD base as Tree/List.
 *
 *   Drag({ id: "a", draggable: true, droppable: true, onDrop: (m) => console.log(m) },
 *     div({}, "Drag me"))
 */
export function Drag(props: DragProps, ...kids: Child[]): Element {
  const {
    id,
    draggable = true,
    droppable = false,
    acceptInside = false,
    disabled = false,
    onDrop,
    class: cls,
    children,
    ...rest
  } = props;

  const dragging = signal(false);
  const content = kids.length > 0 ? kids : children;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(() => cn("sp-drag", dragging() && "is-dragging"), cls),
      "data-drag-id": id,
      draggable: draggable && !disabled ? "true" : undefined,
      ondragstart:
        draggable && !disabled
          ? (e: DragEvent) => {
              dragging(true);
              setDragId(e, id);
            }
          : undefined,
      ondragend:
        draggable && !disabled
          ? (e: DragEvent) => {
              dragging(false);
              clearDragId();
              clearDropMarks((e.currentTarget as HTMLElement).parentElement ?? document);
            }
          : undefined,
      ondragover:
        droppable && !disabled
          ? (e: DragEvent) => {
              const from = getDragId(e);
              if (!from || from === id) return;
              e.preventDefault();
              if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
              const el = e.currentTarget as HTMLElement;
              const root = el.parentElement ?? document;
              clearDropMarks(root);
              markDrop(el, dropPosition(e, el, acceptInside));
            }
          : undefined,
      ondragleave:
        droppable && !disabled
          ? (e: DragEvent) => {
              const next = e.relatedTarget as Node | null;
              const el = e.currentTarget as HTMLElement;
              if (next && el.contains(next)) return;
              markDrop(el, null);
            }
          : undefined,
      ondrop:
        droppable && !disabled
          ? (e: DragEvent) => {
              e.preventDefault();
              const from = getDragId(e);
              const el = e.currentTarget as HTMLElement;
              const root = el.parentElement ?? document;
              clearDropMarks(root);
              clearDragId();
              dragging(false);
              if (!from || from === id) return;
              const position = dropPosition(e, el, acceptInside);
              onDrop?.({ fromId: from, toId: id, position });
            }
          : undefined,
    },
    content,
  );
}
