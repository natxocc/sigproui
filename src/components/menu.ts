import { h } from "sigpro";
import type { Child } from "sigpro";

export interface MenuItem {
  label?: Child;
  onSelect?: () => void;
  shortcut?: string;
  disabled?: boolean;
  /** Renders a check beside the label (checkbox/radio style items). */
  checked?: boolean;
  /** Render as a separator instead of an item. */
  separator?: boolean;
}

/** `"-"` is shorthand for a separator entry. */
export type MenuEntry = MenuItem | "-";

const CHECK = (): Element =>
  h(
    "svg",
    {
      class: "sp-menu-check-icon",
      viewBox: "0 0 24 24",
      width: "14",
      height: "14",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M20 6 9 17l-5-5" }),
  );

export function renderMenuEntry(
  entry: MenuEntry,
  onSelect: (item: MenuItem) => void,
): Element {
  if (entry === "-" || entry.separator) {
    return h("div", { class: "sp-menu-separator", role: "separator" });
  }
  const disabled = entry.disabled === true;
  return h(
    "div",
    {
      role: "menuitem",
      class: "sp-menu-item",
      tabindex: "-1",
      "data-menu-item": "",
      "data-disabled": disabled ? "" : undefined,
      "aria-disabled": disabled ? "true" : undefined,
      onclick: () => {
        if (!disabled) onSelect(entry);
      },
    },
    [
      entry.checked !== undefined
        ? h("span", { class: "sp-menu-check" }, entry.checked ? CHECK() : null)
        : null,
      h("span", { class: "sp-menu-label" }, entry.label ?? ""),
      entry.shortcut
        ? h("span", { class: "sp-menu-shortcut" }, entry.shortcut)
        : null,
    ],
  );
}

export function renderMenu(
  entries: MenuEntry[],
  onSelect: (item: MenuItem) => void,
): Element[] {
  return entries.map((entry) => renderMenuEntry(entry, onSelect));
}

/** Arrow/Home/End/Enter navigation for menu-like popups. */
export function attachMenuKeyboard(menu: HTMLElement): () => void {
  const items = (): HTMLElement[] =>
    Array.from(
      menu.querySelectorAll<HTMLElement>(
        "[data-menu-item]:not([data-disabled])",
      ),
    );

  const onKeyDown = (e: KeyboardEvent): void => {
    const list = items();
    if (list.length === 0) return;
    const idx = list.indexOf(document.activeElement as HTMLElement);

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        list[(idx + 1) % list.length]?.focus();
        break;
      case "ArrowUp":
        e.preventDefault();
        list[idx <= 0 ? list.length - 1 : idx - 1]?.focus();
        break;
      case "Home":
        e.preventDefault();
        list[0]?.focus();
        break;
      case "End":
        e.preventDefault();
        list[list.length - 1]?.focus();
        break;
      case "Enter":
      case " ":
        if (idx >= 0) {
          e.preventDefault();
          list[idx]?.click();
        }
        break;
    }
  };

  menu.addEventListener("keydown", onKeyDown);
  return () => menu.removeEventListener("keydown", onKeyDown);
}
