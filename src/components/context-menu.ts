import type { PropValue } from "@natxocc/sigpro";
import { onCleanup } from "../primitives/dom.ts";
import { listen } from "../primitives/floating.ts";
import { createPopup } from "./_popup.ts";
import { Menu, type MenuEntry, type MenuSize } from "./menu.ts";

export interface ContextMenuProps {
  /** Element that opens the menu on right click. */
  trigger: Element;
  items: PropValue<MenuEntry[]>;
  size?: PropValue<MenuSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * ContextMenu — right-click menu positioned at the pointer. Also opens with
 * the ContextMenu key or Shift+F10 (keyboard accessible).
 */
export function ContextMenu(props: ContextMenuProps): Element {
  const { trigger, items, size, class: cls } = props;
  const point = { x: 0, y: 0 };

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
    point: () => point,
    focusOnOpen: true,
  });

  const disposeContextMenu = listen(trigger, "contextmenu", ((e: Event) => {
    const me = e as MouseEvent;
    me.preventDefault();
    point.x = me.clientX;
    point.y = me.clientY;
    popup.setOpen(true);
  }) as EventListener);

  const disposeKey = listen(trigger, "keydown", ((e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key !== "ContextMenu" && !(ke.shiftKey && ke.key === "F10")) return;
    ke.preventDefault();
    const r = (trigger as HTMLElement).getBoundingClientRect();
    point.x = r.left + 8;
    point.y = r.top + 8;
    popup.setOpen(true);
  }) as EventListener);

  onCleanup(popup.root, disposeContextMenu, disposeKey);
  return popup.root;
}
