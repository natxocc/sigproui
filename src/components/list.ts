import { h, signal } from "sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { createDnd, reorderById } from "../core/dnd.ts";
import { Item } from "./item.ts";
import type { ItemProps, ListTag, ListTagInput } from "./item.ts";

export type { ListTag, ListTagInput };

/** One row of a List. Every visual field accepts normal Child content. */
export interface ListItem {
  /** Stable id used for selection; defaults to the array index. */
  id?: string;
  /** Avatar data (`AvatarProps`) or a custom node shown at the start. */
  avatar?: ItemProps["leading"];
  /** Primary line (sender name, title…). */
  title?: Child;
  /** Secondary line (subject, address…). */
  subtitle?: Child;
  /** Muted preview text. */
  description?: Child;
  /** Small labels rendered as `Tag`s. */
  tags?: ListTagInput[];
  /** Timestamp shown at the right of the title line. */
  time?: Child;
  /** Icons shown at the right of the subtitle line (attachment, favorite…). */
  icons?: Child;
  /** Emphasizes the row with a left accent bar and bold title/subtitle. */
  unread?: PropValue<boolean>;
  /** Third column for actions (play button…), centered vertically. */
  trailing?: Child;
  /** Extra content under the preview. */
  children?: Child;
  disabled?: boolean;
  /** Extra click handler; runs after selection. */
  onclick?: (e: Event) => void;
}

export interface ListProps {
  /** Rows rendered from this array. Replacing/mutating it re-renders the list. */
  items?: PropValue<ListItem[]>;
  /** Selected item id. Getter → controlled, plain value → initial. */
  selected?: PropValue<string | null>;
  onSelect?: (id: string, item: ListItem) => void;
  /** Show dividers between rows. Default true. */
  dividers?: boolean;
  /** Enables drag-and-drop row reordering. */
  draggable?: boolean;
  /** Called when a row is dropped at a new position. */
  onReorder?: (fromIndex: number, toIndex: number) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const keyOf = (item: ListItem, index: number): string => item.id ?? String(index);

const isNestedInteractive = (target: EventTarget | null, row: Element): boolean => {
  if (!(target instanceof Element)) return false;
  const hit = target.closest("button, a, input, select, textarea, [role='button']");
  return hit != null && hit !== row && row.contains(hit);
};

/**
 * List — vertical list of rich rows: avatar, header, subtitle, preview,
 * tags, time and selection. Built for inboxes, message lists, search results
 * and any master list; compose the detail pane separately.
 *
 * Rows are rendered with `Item`, so the same visual row can be used standalone.
 */
export function List(props: ListProps = {}): Element {
  const {
    items,
    selected,
    onSelect,
    dividers = true,
    draggable = false,
    onReorder,
    class: cls,
    ...rest
  } = props;

  const getItems = (): ListItem[] => {
    const value = readProp(items);
    return Array.isArray(value) ? value : [];
  };

  const selectable = selected !== undefined || onSelect !== undefined;
  const selectedState = useStateValue<string | null>(selected, null);
  const dragKey = signal<string | null>(null);

  const select = (item: ListItem, key: string): void => {
    selectedState.write(key);
    onSelect?.(key, item);
  };

  const activate = (item: ListItem, key: string, e: Event): void => {
    if (item.disabled) return;
    if (selectable) select(item, key);
    item.onclick?.(e);
  };

  const rowTabIndex = (item: ListItem, index: number, key: string): number | undefined => {
    if (item.disabled) return -1;
    if (!selectable) return item.onclick ? 0 : undefined;
    const current = selectedState.read();
    if (current != null) return current === key ? 0 : -1;
    const first = getItems().findIndex((entry) => !entry.disabled);
    return first === index ? 0 : -1;
  };

  const rowKeyDown = (e: KeyboardEvent, item: ListItem, index: number): void => {
    if (item.disabled) return;
    const row = e.currentTarget as HTMLElement;
    if (isNestedInteractive(e.target, row)) return;

    if (selectable && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      const rows = Array.from(row.parentElement?.children ?? []).filter(
        (el): el is HTMLElement =>
          el instanceof HTMLElement &&
          el.classList.contains("sp-list-item") &&
          el.getAttribute("aria-disabled") !== "true",
      );
      const at = rows.indexOf(row);
      if (at < 0 || rows.length === 0) return;
      let next = at;
      if (e.key === "ArrowDown") next = (at + 1) % rows.length;
      else if (e.key === "ArrowUp") next = (at - 1 + rows.length) % rows.length;
      else if (e.key === "Home") next = 0;
      else next = rows.length - 1;
      const targetRow = rows[next]!;
      targetRow.focus();
      const targetIndex = Number(targetRow.dataset.index);
      const targetItem = getItems()[targetIndex];
      if (targetItem && !targetItem.disabled) select(targetItem, keyOf(targetItem, targetIndex));
      return;
    }

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(item, keyOf(item, index), e);
    }
  };

  const rowNode = (item: ListItem, index: number): Element => {
    const key = keyOf(item, index);
    const interactive = selectable || typeof item.onclick === "function";
    const canDrag = draggable && !item.disabled;

    const dnd = draggable
      ? createDnd({
          id: key,
          canDrag,
          canDrop: true,
          onDragChange: (v) => dragKey(v ? key : null),
          onDrop: (move) => {
            if (!onReorder) return;
            const list = getItems();
            const fromIndex = list.findIndex((it, i) => keyOf(it, i) === move.fromId);
            const toBase = list.findIndex((it, i) => keyOf(it, i) === move.toId);
            if (fromIndex < 0 || toBase < 0) return;
            let toIndex = move.position === "before" ? toBase : toBase + 1;
            if (fromIndex < toIndex) toIndex -= 1;
            if (fromIndex !== toIndex) onReorder(fromIndex, toIndex);
          },
        })
      : undefined;

    return Item({
      leading: item.avatar,
      title: item.title,
      subtitle: item.subtitle,
      description: item.description,
      tags: item.tags,
      meta: item.time,
      icons: item.icons,
      trailing: item.trailing,
      children: item.children,
      unread: item.unread,
      disabled: item.disabled,
      interactive,
      selected: () => (selectable ? selectedState.read() === key : false),
      class: () => cn(dragKey() === key && "is-dragging"),
      role: selectable ? "option" : "listitem",
      "data-index": String(index),
      "data-key": key,
      tabindex: interactive ? () => rowTabIndex(item, index, key) : undefined,
      onclick: interactive
        ? (e: MouseEvent) => {
            if (item.disabled) return;
            const row = e.currentTarget as HTMLElement;
            if (isNestedInteractive(e.target, row)) return;
            row.focus({ preventScroll: true });
            activate(item, key, e);
          }
        : undefined,
      onkeydown: interactive ? (e: KeyboardEvent) => rowKeyDown(e, item, index) : undefined,
      ...(dnd ?? {}),
    });
  };

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(cn("sp-list", !dividers && "sp-list--no-dividers"), cls),
      role: selectable ? "listbox" : "list",
    },
    () => getItems().map(rowNode),
  );
}
