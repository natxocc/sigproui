import type { PropValue } from "@natxocc/sigpro";
import type { Align, Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";
import { Menu, type MenuEntry, type MenuSize } from "./menu.ts";

export interface DropdownMenuProps {
  trigger: Element;
  items: MenuEntry[];
  side?: Side;
  align?: Align;
  sideOffset?: number;
  size?: PropValue<MenuSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * DropdownMenu — menu anchored under a trigger, with roving keyboard focus,
 * separators, shortcuts and checkable items.
 *
 *   DropdownMenu({
 *     trigger: Button({ variant: "outline" }, "Acciones"),
 *     items: [
 *       { label: "Editar", shortcut: "⌘E", onSelect: edit },
 *       "-",
 *       { label: "Eliminar", onSelect: remove },
 *     ],
 *   })
 */
export function DropdownMenu(props: DropdownMenuProps): Element {
  const {
    trigger,
    items,
    side = "bottom",
    align = "start",
    sideOffset = 6,
    size,
    class: cls,
  } = props;

  let popup!: ReturnType<typeof createPopup>;
  const menu = Menu({
    items,
    class: cls,
    framed: true,
    size,
    onSelect: () => popup.setOpen(false),
  }) as HTMLElement;

  popup = createPopup({
    trigger,
    content: menu,
    side,
    align,
    sideOffset,
    focusOnOpen: true,
    toggleOnClick: true,
    onKeyDown: (e, api) => {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        if (trigger instanceof HTMLButtonElement) return;
        e.preventDefault();
        api.setOpen(true);
      }
    },
  });

  return popup.root;
}
