import { h, signal } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { createDnd } from "../core/dnd.ts";
import { isChildArg } from "../core/args.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Checkbox } from "./checkbox.ts";
import { Item } from "./item.ts";
import type { ItemContentProps, ItemProps, ListTag, ListTagInput } from "./item.ts";
import { t } from "../lang/index.ts";

export type { ListTag, ListTagInput };

/** One row of a List. Every visual field accepts normal Child content. */
export interface ListItem extends ItemContentProps {
  /** Stable id used for selection; defaults to the array index. */
  id?: string;
  /** Avatar data (`AvatarProps`) or a custom node shown at the start (alias of `Item`'s `leading`). */
  avatar?: ItemProps["leading"];
  /** Timestamp shown at the right of the title line (alias of `Item`'s `meta`). */
  time?: Child;
  /** Extra click handler; runs after selection. */
  onclick?: (e: Event) => void;
}

/** A titled group of rows, e.g. date buckets in an inbox. */
export interface ListSection {
  id?: string;
  label?: Child;
  items: ListItem[];
}

export interface ListProps {
  /** Rows rendered from this array. Replacing/mutating it re-renders the list. */
  items?: PropValue<ListItem[]>;
  /** Grouped rows with section headers. Replaces `items` when provided. */
  sections?: PropValue<ListSection[]>;
  /** Selected item id. Getter → controlled, plain value → initial. */
  selected?: PropValue<string | null>;
  onSelect?: (id: string, item: ListItem) => void;
  /** Called when a row is double-clicked (nested buttons, links and checkboxes are ignored). */
  onDoubleClick?: (id: string, item: ListItem, event: MouseEvent) => void;
  /**
   * Checkbox multi-selection. Pass `selectedIds` (controlled getter or seed)
   * and/or `onSelectionChange`. Row clicks still fire `onSelect`.
   */
  selectedIds?: PropValue<string[]>;
  onSelectionChange?: (ids: string[]) => void;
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

/** Map a List row to Item props; `List` owns selection/interaction overrides. */
const toItemProps = (item: ListItem, overrides: Partial<ItemProps> = {}): ItemProps => {
  const { id: _id, avatar, time, onclick: _onclick, ...rest } = item;
  return {
    ...rest,
    leading: avatar,
    meta: time,
    ...overrides,
  };
};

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
 * Pass `sections` for grouped rows (date buckets, categories) and
 * `selectedIds`/`onSelectionChange` for a checkbox column.
 */
export function List(props: ListProps = {}): Element {
  const {
    items,
    sections,
    selected,
    onSelect,
    onDoubleClick,
    selectedIds,
    onSelectionChange,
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

  const getSections = (): ListSection[] | null => {
    if (sections === undefined) return null;
    const value = readProp(sections);
    return Array.isArray(value) ? value : [];
  };

  const flatItems = (): ListItem[] => {
    const sec = getSections();
    if (!sec) return getItems();
    return sec.flatMap((s) => s.items ?? []);
  };

  const selectable = selected !== undefined || onSelect !== undefined;
  const checkboxMode = selectedIds !== undefined || onSelectionChange !== undefined;
  const selectedState = useStateValue<string | null>(selected, null);
  const selectedIdsState = useStateValue<string[]>(selectedIds, [], onSelectionChange);
  const dragKey = signal<string | null>(null);

  const selectedSet = (): Set<string> => new Set(selectedIdsState.read() ?? []);
  const isRowChecked = (key: string): boolean => selectedSet().has(key);

  const toggleRow = (key: string, checked: boolean): void => {
    const current = selectedIdsState.read() ?? [];
    const next = checked
      ? current.includes(key) ? current : [...current, key]
      : current.filter((id) => id !== key);
    selectedIdsState.write(next);
  };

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
    const flat = flatItems();
    const first = flat.findIndex((entry) => !entry.disabled);
    return first === index ? 0 : -1;
  };

  const rowKeyDown = (e: KeyboardEvent, item: ListItem, index: number, key: string): void => {
    if (item.disabled) return;
    const row = e.currentTarget as HTMLElement;
    if (isNestedInteractive(e.target, row)) return;

    if (selectable && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      const root = row.closest(".ig-list");
      const rows = root
        ? Array.from(root.querySelectorAll<HTMLElement>(".ig-list-item")).filter(
            (el) => el.getAttribute("aria-disabled") !== "true",
          )
        : [];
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
      const targetItem = flatItems()[targetIndex];
      if (targetItem && !targetItem.disabled) {
        const target = targetRow.dataset.key ?? keyOf(targetItem, targetIndex);
        select(targetItem, target);
      }
      return;
    }

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(item, key, e);
    }
  };

  const leadingWithCheckbox = (item: ListItem, key: string): Child => {
    if (!checkboxMode) return item.avatar as Child;
    const hasAvatar = item.avatar != null && item.avatar !== false;
    const avatarNode = hasAvatar
      ? isChildArg(item.avatar)
        ? (item.avatar as Child)
        : (Avatar(item.avatar as AvatarProps) as unknown as Child)
      : null;
    const box = Checkbox({
      class: "ig-list-checkbox",
      checked: () => isRowChecked(key),
      disabled: item.disabled,
      "aria-label": t("ig.selectRow"),
      onCheckedChange: (checked) => toggleRow(key, checked),
      onclick: (e: Event) => e.stopPropagation(),
    });
    return h("span", { class: "ig-list-leading" }, [box, avatarNode]);
  };

  const rowNode = (item: ListItem, index: number): Element => {
    const key = keyOf(item, index);
    const interactive =
      selectable ||
      checkboxMode ||
      typeof item.onclick === "function" ||
      typeof onDoubleClick === "function";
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

    return Item(
      toItemProps(item, {
        leading: leadingWithCheckbox(item, key),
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
        ondblclick: onDoubleClick
          ? (e: MouseEvent) => {
              if (item.disabled) return;
              const row = e.currentTarget as HTMLElement;
              if (isNestedInteractive(e.target, row)) return;
              onDoubleClick(key, item, e);
            }
          : undefined,
        onkeydown: interactive ? (e: KeyboardEvent) => rowKeyDown(e, item, index, key) : undefined,
        ...(dnd ?? {}),
      }),
    );
  };

  const renderFlat = (): Element[] => getItems().map((item, index) => rowNode(item, index));

  const renderSections = (): Element[] => {
    const out: Element[] = [];
    let index = 0;
    for (const section of getSections() ?? []) {
      if (section.label != null) {
        out.push(
          h(
            "div",
            {
              class: "ig-list-section-label",
              role: "presentation",
            },
            section.label,
          ),
        );
      }
      const rows = (section.items ?? []).map((item) => {
        const node = rowNode(item, index);
        index += 1;
        return node;
      });
      out.push(
        h(
          "div",
          {
            class: "ig-list-section",
            role: "group",
            "data-section": section.id,
          },
          rows,
        ),
      );
    }
    return out;
  };

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(cn("ig-list", !dividers && "ig-list--no-dividers"), cls),
      role: selectable || checkboxMode ? "listbox" : "list",
    },
    () => (getSections() ? renderSections() : renderFlat()),
  );
}
