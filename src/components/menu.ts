import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass, cn } from "../core/cn.ts";

export interface MenuItem {
  label?: Child;
  onSelect?: () => void;
  shortcut?: string;
  disabled?: boolean;
  /** Renders a check beside the label (checkbox/radio style items). */
  checked?: boolean;
  /** Render as a separator instead of an item. */
  separator?: boolean;
  /**
   * Nested items. An item with children is a header: clicking it only
   * expands/collapses the subtree (its own onSelect never runs).
   */
  children?: MenuEntry[];
  /** Start with this header expanded. */
  defaultExpanded?: boolean;
}

/** `"-"` is shorthand for a separator entry. */
export type MenuEntry = MenuItem | "-";

export type MenuSize = "sm" | "default" | "lg";

export interface MenuProps {
  items: PropValue<MenuEntry[]>;
  /** Called after a leaf item's own onSelect. Headers never trigger it. */
  onSelect?: (item: MenuItem) => void;
  /**
   * Add the floating menu frame (border, shadow, background). Default
   * `false`: Menu is headless, usable inside a drawer/panel.
   */
  framed?: PropValue<boolean>;
  size?: PropValue<MenuSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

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

const CHEVRON = (): Element =>
  h(
    "svg",
    {
      class: "sp-menu-chevron",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m6 9 6 6 6-6" }),
  );

interface RenderCtx {
  select: (item: MenuItem) => void;
  toggle: (path: string) => void;
  isOpen: (path: string) => boolean;
}

function collectExpanded(entries: MenuEntry[], prefix = ""): string[] {
  const out: string[] = [];
  entries.forEach((entry, i) => {
    if (entry === "-" || !entry.children?.length) return;
    const path = prefix ? `${prefix}.${i}` : String(i);
    if (entry.defaultExpanded) out.push(path);
    out.push(...collectExpanded(entry.children, path));
  });
  return out;
}

function rowContents(entry: MenuItem, trailing: Child): Child[] {
  return [
    entry.checked !== undefined
      ? h("span", { class: "sp-menu-check" }, entry.checked ? CHECK() : null)
      : null,
    h("span", { class: "sp-menu-label" }, entry.label ?? ""),
    entry.shortcut
      ? h("span", { class: "sp-menu-shortcut" }, entry.shortcut)
      : null,
    trailing,
  ];
}

function renderEntry(
  entry: MenuEntry,
  ctx: RenderCtx,
  path: string,
): Element {
  if (entry === "-" || entry.separator) {
    return h("div", { class: "sp-menu-separator", role: "separator" });
  }
  const disabled = entry.disabled === true;
  const common = {
    tabindex: "-1",
    "data-menu-item": "",
    "data-disabled": disabled ? "" : undefined,
    "aria-disabled": disabled ? "true" : undefined,
  };

  // Header: items with children only expand/collapse, never select.
  if (entry.children?.length) {
    return h(
      "div",
      {
        class: "sp-menu-group",
        "data-state": () => (ctx.isOpen(path) ? "open" : "closed"),
      },
      [
        h(
          "div",
          {
            ...common,
            role: "menuitem",
            class: "sp-menu-item sp-menu-header",
            "aria-haspopup": "true",
            "aria-expanded": () => (ctx.isOpen(path) ? "true" : "false"),
            onclick: () => {
              if (!disabled) ctx.toggle(path);
            },
          },
          rowContents(entry, CHEVRON()),
        ),
        h(
          "div",
          {
            class: "sp-menu-panel",
            "data-state": () => (ctx.isOpen(path) ? "open" : "closed"),
            inert: () => !ctx.isOpen(path),
          },
          h(
            "div",
            { class: "sp-menu-panel-inner" },
            entry.children.map((child, i) =>
              renderEntry(child, ctx, `${path}.${i}`),
            ),
          ),
        ),
      ],
    );
  }

  return h(
    "div",
    {
      ...common,
      role: "menuitem",
      class: "sp-menu-item",
      onclick: () => {
        if (!disabled) ctx.select(entry);
      },
    },
    rowContents(entry, null),
  );
}

/**
 * Menu — static, reusable list of menu items (also the panel rendered by
 * DropdownMenu and ContextMenu). Items with `children` are headers that
 * only expand/collapse, at any depth.
 *
 *   Menu({ items: [
 *     { label: "File", children: [{ label: "New" }, { label: "Open" }] },
 *     { label: "Quit", shortcut: "⌘Q", onSelect: quit },
 *   ] })
 */
export function Menu(props: MenuProps): Element {
  const { items, onSelect, framed, size, class: cls, ...rest } = props;
  const getItems = (): MenuEntry[] =>
    typeof items === "function" ? (items as () => MenuEntry[])() : items;
  const expanded = signal<string[]>(collectExpanded(getItems()));

  const ctx: RenderCtx = {
    select: (item) => {
      item.onSelect?.();
      onSelect?.(item);
    },
    toggle: (path) => {
      const cur = expanded();
      expanded(
        cur.includes(path) ? cur.filter((p) => p !== path) : [...cur, path],
      );
    },
    isOpen: (path) => expanded().includes(path),
  };

  const base = () => {
    const s = typeof size === "function" ? (size as () => MenuSize)() : size;
    return cn(
      "sp-menu",
      framed ? "sp-menu--panel" : undefined,
      s === "sm" ? "sp-menu--sm" : s === "lg" ? "sp-menu--lg" : undefined,
    );
  };
  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass(base, cls),
      role: "menu",
      tabindex: "-1",
    },
    () =>
      getItems().map((entry, i) => renderEntry(entry, ctx, String(i))),
  ) as HTMLElement;

  const disposeKeys = attachMenuKeyboard(root);
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(
    disposeKeys,
  );

  return root;
}

/** Arrow/Home/End/Enter navigation for menu-like popups. */
export function attachMenuKeyboard(menu: HTMLElement): () => void {
  const items = (): HTMLElement[] =>
    Array.from(
      menu.querySelectorAll<HTMLElement>(
        "[data-menu-item]:not([data-disabled])",
      ),
    ).filter((el) => !el.closest('.sp-menu-panel[data-state="closed"]'));

  const onKeyDown = (e: KeyboardEvent): void => {
    const list = items();
    if (list.length === 0) return;
    const idx = list.indexOf(document.activeElement as HTMLElement);
    const current = idx >= 0 ? list[idx] : undefined;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        list[(idx + 1) % list.length]?.focus();
        break;
      case "ArrowUp":
        e.preventDefault();
        list[idx <= 0 ? list.length - 1 : idx - 1]?.focus();
        break;
      case "ArrowRight":
        if (current?.getAttribute("aria-expanded") === "false") {
          e.preventDefault();
          current.click();
        }
        break;
      case "ArrowLeft":
        if (current?.getAttribute("aria-expanded") === "true") {
          e.preventDefault();
          current.click();
        }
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
        if (current) {
          e.preventDefault();
          current.click();
        }
        break;
    }
  };

  menu.addEventListener("keydown", onKeyDown);
  return () => menu.removeEventListener("keydown", onKeyDown);
}
