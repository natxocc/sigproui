import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Tag } from "./tag.ts";
import type { TagVariant } from "./tag.ts";
import { clearDropMarks, dropPosition, getDragId, markDrop, setDragId } from "../core/dnd.ts";

export interface ListTag {
  label: Child;
  variant?: PropValue<TagVariant>;
}

export type ListTagInput = string | ListTag;

/** One row of a List. Every visual field accepts normal Child content. */
export interface ListItem {
  /** Stable id used for selection; defaults to the array index. */
  id?: string;
  /** Avatar data (`AvatarProps`) or a custom node shown at the start. */
  avatar?: AvatarProps | Child;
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

const renderTag = (tag: ListTagInput): Element =>
  typeof tag === "string"
    ? Tag({}, tag)
    : Tag({ variant: tag.variant }, tag.label);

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
 *   List({
 *     selected,
 *     onSelect: (id) => selected(id),
 *     items: [
 *       {
 *         id: "ana",
 *         avatar: { text: "AN" },
 *         title: "Ana López",
 *         subtitle: "Deploy finished",
 *         description: "The build is green…",
 *         time: "10:24",
 *         unread: true,
 *         tags: [{ label: "Work", variant: "info" }],
 *       },
 *     ],
 *   })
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
    const value = typeof items === "function" ? (items as () => ListItem[])() : items;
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
    const unread = (): boolean =>
      typeof item.unread === "function" ? Boolean((item.unread as () => boolean)()) : Boolean(item.unread);

    const avatarNode =
      item.avatar != null && item.avatar !== false
        ? h(
            "div",
            { class: "sp-list-avatar" },
            isChildArg(item.avatar) ? (item.avatar as Child) : Avatar(item.avatar as AvatarProps),
          )
        : null;

    const content: Child[] = [];
    const hasHeader =
      (item.title != null && item.title !== false) ||
      (item.time != null && item.time !== false);
    if (hasHeader) {
      content.push(
        h("div", { class: "sp-list-header" }, [
          h("span", { class: "sp-list-title" }, item.title ?? ""),
          item.time != null && item.time !== false
            ? h("span", { class: "sp-list-time" }, item.time)
            : null,
        ]),
      );
    }
    const hasSubheader =
      (item.subtitle != null && item.subtitle !== false) ||
      (item.icons != null && item.icons !== false);
    if (hasSubheader) {
      content.push(
        h("div", { class: "sp-list-subheader" }, [
          item.subtitle != null && item.subtitle !== false
            ? h("span", { class: "sp-list-subtitle" }, item.subtitle)
            : null,
          item.icons != null && item.icons !== false
            ? h("span", { class: "sp-list-icons" }, item.icons)
            : null,
        ]),
      );
    }
    if (item.description != null && item.description !== false) {
      content.push(h("div", { class: "sp-list-description" }, item.description));
    }
    if (item.tags && item.tags.length > 0) {
      content.push(h("div", { class: "sp-list-tags" }, item.tags.map(renderTag)));
    }
    if (item.children != null && item.children !== false) {
      content.push(h("div", { class: "sp-list-extra" }, item.children));
    }

    const trailingNode =
      item.trailing != null && item.trailing !== false
        ? h("div", { class: "sp-list-actions" }, item.trailing)
        : null;

    const attrs: Record<string, unknown> = {
      class: () => cn("sp-list-item", dragKey() === key && "is-dragging"),
      role: selectable ? "option" : "listitem",
      "data-index": String(index),
      "data-key": key,
      "data-interactive": String(interactive),
      "data-unread": () => String(unread()),
      draggable: canDrag ? "true" : undefined,
    };
    if (selectable) {
      attrs["aria-selected"] = () => String(selectedState.read() === key);
      attrs["data-selected"] = () => String(selectedState.read() === key);
    }
    if (item.disabled) attrs["aria-disabled"] = "true";
    if (interactive) {
      attrs.tabindex = () => rowTabIndex(item, index, key);
      attrs.onclick = (e: MouseEvent) => {
        if (item.disabled) return;
        const row = e.currentTarget as HTMLElement;
        if (isNestedInteractive(e.target, row)) return;
        row.focus({ preventScroll: true });
        activate(item, key, e);
      };
      attrs.onkeydown = (e: KeyboardEvent) => rowKeyDown(e, item, index);
    }
    if (canDrag) {
      attrs.ondragstart = (e: DragEvent) => {
        dragKey(key);
        setDragId(e, key);
      };
      attrs.ondragend = (e: DragEvent) => {
        dragKey(null);
        clearDropMarks((e.currentTarget as HTMLElement).closest(".sp-list") ?? document);
      };
    }
    if (draggable) {
      attrs.ondragover = (e: DragEvent) => {
        const from = dragKey() || getDragId(e);
        if (!from || from === key) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        const root = (e.currentTarget as HTMLElement).closest(".sp-list");
        if (root) clearDropMarks(root);
        markDrop(e.currentTarget as HTMLElement, dropPosition(e, e.currentTarget as Element, false));
      };
      attrs.ondragleave = (e: DragEvent) => {
        const next = e.relatedTarget as Node | null;
        if (next && (e.currentTarget as HTMLElement).contains(next)) return;
        markDrop(e.currentTarget as HTMLElement, null);
      };
      attrs.ondrop = (e: DragEvent) => {
        e.preventDefault();
        const from = dragKey() || getDragId(e);
        const root = (e.currentTarget as HTMLElement).closest(".sp-list");
        if (root) clearDropMarks(root);
        dragKey(null);
        if (!from || from === key) return;
        const list = getItems();
        const fromIndex = list.findIndex((it, i) => keyOf(it, i) === from);
        const toBase = list.findIndex((it, i) => keyOf(it, i) === key);
        if (fromIndex < 0 || toBase < 0) return;
        const pos = dropPosition(e, e.currentTarget as Element, false);
        let toIndex = pos === "before" ? toBase : toBase + 1;
        if (fromIndex < toIndex) toIndex -= 1;
        if (fromIndex === toIndex) return;
        onReorder?.(fromIndex, toIndex);
      };
    }

    return h("div", attrs, [avatarNode, h("div", { class: "sp-list-content" }, content), trailingNode].filter(Boolean));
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
