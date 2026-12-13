import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { createFloating, listen } from "../primitives/floating.ts";
import {
  attachMenuKeyboard,
  renderMenu,
  type MenuEntry,
  type MenuItem,
} from "./menu.ts";

export interface ContextMenuProps {
  /** Element that opens the menu on right click. */
  target: Element;
  items: MenuEntry[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * ContextMenu — right-click menu positioned at the pointer. Also opens with
 * the ContextMenu key or Shift+F10 (keyboard accessible).
 */
export function ContextMenu(props: ContextMenuProps): Element {
  const { target, items, class: cls } = props;
  const open = signal(false);
  const point = { x: 0, y: 0 };

  const select = (item: MenuItem): void => {
    open(false);
    item.onSelect?.();
  };

  const menu = h(
    "div",
    {
      class: mergeClass("sp-menu", cls),
      role: "menu",
      tabindex: "-1",
    },
    renderMenu(items, select),
  ) as HTMLElement;

  const disposeKeys = attachMenuKeyboard(menu);

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    content: menu,
    point: () => point,
    focusOnOpen: true,
  });

  const disposeContextMenu = listen(target, "contextmenu", ((e: Event) => {
    const me = e as MouseEvent;
    me.preventDefault();
    point.x = me.clientX;
    point.y = me.clientY;
    open(true);
  }) as EventListener);

  const disposeKey = listen(target, "keydown", ((e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key !== "ContextMenu" && !(ke.shiftKey && ke.key === "F10")) return;
    ke.preventDefault();
    const r = (target as HTMLElement).getBoundingClientRect();
    point.x = r.left + 8;
    point.y = r.top + 8;
    open(true);
  }) as EventListener);

  const root = h("span", { class: "sp-popup-root" }, target) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    disposeContextMenu();
    disposeKey();
    disposeKeys();
    disposeFloating();
  });

  return root;
}
