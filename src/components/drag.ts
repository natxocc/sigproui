import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { createDnd } from "../core/dnd.ts";
import type { DragMove } from "../core/dnd.ts";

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
 *
 *   <Drag id="a" droppable onDrop={(m) => items(reorderById(items(), m))}>...</Drag>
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
  const dnd = createDnd({
    id,
    canDrag: draggable && !disabled,
    canDrop: droppable && !disabled,
    acceptInside,
    onDragChange: dragging,
    onDrop,
  });

  return h(
    "div",
    {
      ...rest,
      ...dnd,
      class: mergeClass(() => cn("sp-drag", dragging() && "is-dragging"), cls),
      "data-drag-id": id,
    },
    content,
  );
}
