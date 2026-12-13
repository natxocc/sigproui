import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating, listen } from "../primitives/floating.ts";
import type { Align, Side } from "../primitives/popper.ts";
import {
  attachMenuKeyboard,
  renderMenu,
  type MenuEntry,
  type MenuItem,
} from "./menu.ts";

export interface DropdownMenuProps {
  trigger: Element;
  items: MenuEntry[];
  side?: Side;
  align?: Align;
  sideOffset?: number;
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
  const { trigger, items, side = "bottom", align = "start", sideOffset = 6, class: cls } =
    props;

  const open = signal(false);
  const guard = createDismissGuard();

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
    onOutside: () => {
      guard.mark();
      open(false);
    },
    content: menu,
    anchor: trigger as HTMLElement,
    side,
    align,
    sideOffset,
    focusOnOpen: true,
    guard,
  });

  const disposeClick = listen(trigger, "click", () => {
    if (guard.recent()) return;
    open(!open());
  });

  const disposeKey = listen(trigger, "keydown", ((e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key === "ArrowDown" || ke.key === "Enter" || ke.key === " ") {
      if (trigger instanceof HTMLButtonElement) return;
      ke.preventDefault();
      open(true);
    }
  }) as EventListener);

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    disposeClick();
    disposeKey();
    disposeKeys();
    disposeFloating();
  });

  return root;
}
