import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";
import { Checkbox } from "./checkbox.ts";
import { t } from "../lang/index.ts";
import { clearDragId, clearDropMarks, dropPosition, getDragId, isDescendantId, markDrop, setDragId } from "../core/dnd.ts";
import type { DragMove, DropPosition } from "../core/dnd.ts";

export interface TreeItem {
  id: string;
  label: string;
  /** Icon shown before the label (e.g. `Icon({ name: "folder" })`). */
  icon?: Child;
  children?: TreeItem[];
  disabled?: boolean;
}

export interface TreeProps {
  items: PropValue<TreeItem[]>;
  /** Shows a checkbox on every node; parent boxes are tri-state. */
  checkable?: boolean;
  /** Checked leaf ids. Getter → controlled, plain value → initial. */
  checked?: PropValue<string[]>;
  onCheckedChange?: (checked: string[]) => void;
  /** Selected node id. Getter → controlled, plain value → initial. */
  selected?: PropValue<string | null>;
  onSelect?: (id: string, node: TreeItem) => void;
  /** Expanded node ids. Getter → controlled, plain value → initial. */
  expanded?: PropValue<string[]>;
  onExpandedChange?: (expanded: string[]) => void;
  /** Built-in quick search over node labels. Default: true. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Message shown when the search has no matches. */
  empty?: string;
  /** Enables dragging rows to reorder/move nodes. */
  draggable?: boolean;
  /** Called when a dragged node is dropped on another node. */
  onMove?: (move: DragMove) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const isBranch = (node: TreeItem): boolean =>
  Array.isArray(node.children) && node.children.length > 0;

const collectLeaves = (node: TreeItem, out: string[] = []): string[] => {
  if (!isBranch(node)) {
    if (!node.disabled) out.push(node.id);
  } else {
    for (const child of node.children!) collectLeaves(child, out);
  }
  return out;
};

const allLeaves = (items: TreeItem[]): string[] => {
  const out: string[] = [];
  for (const item of items) collectLeaves(item, out);
  return out;
};

const SEARCH_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-tree-search-icon",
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
    [h("circle", { cx: "11", cy: "11", r: "8" }), h("path", { d: "m21 21-4.3-4.3" })],
  );

const CHEVRON_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-tree-chevron-icon",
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
    h("path", { d: "m9 18 6-6-6-6" }),
  );

/**
 * Tree — nested, collapsible tree with optional tri-state checkboxes and a
 * built-in quick search that filters labels in place.
 *
 *   Tree({
 *     items: [
 *       { id: "src", label: "src", children: [{ id: "main", label: "main.ts" }] },
 *     ],
 *     checkable: true,
 *     onCheckedChange: (ids) => console.log(ids),
 *   })
 */
export function Tree(props: TreeProps): Element {
  const {
    items,
    checkable = false,
    checked,
    onCheckedChange,
    selected,
    onSelect,
    expanded,
    onExpandedChange,
    searchable = true,
    searchPlaceholder,
    empty,
    draggable = false,
    onMove,
    class: cls,
    ...rest
  } = props;

  const checkedState = useStateValue<string[]>(checked, [], onCheckedChange);
  const expandedState = useStateValue<string[]>(expanded, [], onExpandedChange);

  const getItems = (): TreeItem[] => {
    const v = typeof items === "function" ? (items as () => TreeItem[])() : items;
    return Array.isArray(v) ? v : [];
  };

  // id → node index so onSelect can hand back the picked node itself.
  const nodeById = (): Map<string, TreeItem> => {
    const map = new Map<string, TreeItem>();
    const indexNode = (n: TreeItem): void => {
      map.set(n.id, n);
      n.children?.forEach(indexNode);
    };
    getItems().forEach(indexNode);
    return map;
  };

  const selectedState = useStateValue<string | null>(
    selected,
    null,
    onSelect ? (v) => { if (v != null) { const n = nodeById().get(v); if (n) onSelect(v, n); } } : undefined,
  );
  const query = signal("");
  const listId = uid("sp-tree");
  const order = (): string[] => allLeaves(getItems());
  const dragId = signal<string | null>(null);

  const checkedSet = (): Set<string> => new Set(checkedState.read());
  const isChecked = (node: TreeItem): boolean => {
    const set = checkedSet();
    const leaves = isBranch(node) ? collectLeaves(node) : [node.id];
    return leaves.length > 0 && leaves.every((l) => set.has(l));
  };
  const isIndeterminate = (node: TreeItem): boolean => {
    if (!isBranch(node)) return false;
    const set = checkedSet();
    const leaves = collectLeaves(node);
    const some = leaves.some((l) => set.has(l));
    return some && !leaves.every((l) => set.has(l));
  };

  const toggleCheck = (node: TreeItem): void => {
    if (node.disabled) return;
    const set = checkedSet();
    const leaves = isBranch(node) ? collectLeaves(node) : [node.id];
    const all = leaves.length > 0 && leaves.every((l) => set.has(l));
    for (const leaf of leaves) {
      if (all) set.delete(leaf);
      else set.add(leaf);
    }
    checkedState.write(order().filter((id) => set.has(id)));
  };

  const toggleExpand = (node: TreeItem): void => {
    if (!isBranch(node) || node.disabled) return;
    const current = expandedState.read();
    expandedState.write(
      current.includes(node.id)
        ? current.filter((id) => id !== node.id)
        : [...current, node.id],
    );
  };

  const searching = (): boolean => query().trim() !== "";

  // Cache the visible-id set per query: every node calls this reactively.
  let cachedQuery: string | undefined;
  let cachedVisible: Set<string> | null = null;
  const visibleSet = (): Set<string> | null => {
    const q = query().trim().toLowerCase();
    if (q === cachedQuery) return cachedVisible;
    cachedQuery = q;
    if (!q) {
      cachedVisible = null;
      return null;
    }
    const visible = new Set<string>();
    const addAll = (n: TreeItem): void => {
      visible.add(n.id);
      n.children?.forEach(addAll);
    };
    const walk = (n: TreeItem): boolean => {
      const self = n.label.toLowerCase().includes(q);
      let childMatch = false;
      for (const child of n.children ?? []) {
        if (walk(child)) childMatch = true;
      }
      if (self) {
        addAll(n);
        return true;
      }
      if (childMatch) {
        visible.add(n.id);
        return true;
      }
      return false;
    };
    getItems().forEach(walk);
    cachedVisible = visible;
    return visible;
  };

  const noMatches = (): boolean => {
    const visible = visibleSet();
    return visible !== null && visible.size === 0;
  };

  const isExpanded = (node: TreeItem): boolean =>
    isBranch(node) && (searching() || expandedState.read().includes(node.id));

  const renderLabel = (label: string): Element | string | (string | Element)[] => {
    const q = query().trim();
    if (!q) return label;
    const needle = q.toLowerCase();
    const hay = label.toLowerCase();
    let from = 0;
    let idx = hay.indexOf(needle, from);
    if (idx === -1) return label;
    const parts: (string | Element)[] = [];
    while (idx !== -1) {
      if (idx > from) parts.push(label.slice(from, idx));
      parts.push(h("mark", { class: "sp-tree-highlight" }, label.slice(idx, idx + q.length)));
      from = idx + q.length;
      idx = hay.indexOf(needle, from);
    }
    if (from < label.length) parts.push(label.slice(from));
    return parts;
  };

  const visibleRows = (el: Element): HTMLElement[] => {
    const tree = el.closest(".sp-tree");
    if (!tree) return [];
    return Array.from(tree.querySelectorAll<HTMLElement>(".sp-tree-row")).filter(
      (r) => r.offsetParent !== null,
    );
  };

  const onRowKeyDown = (node: TreeItem, e: KeyboardEvent): void => {
    const row = e.currentTarget as HTMLElement;
    if (e.key === "Enter" || e.key === " ") {
      if (e.target !== row) return;
      e.preventDefault();
      if (node.disabled) return;
      selectedState.write(node.id);
      if (isBranch(node)) toggleExpand(node);
      return;
    }
    if (e.key === "ArrowRight") {
      if (!isBranch(node) || node.disabled) return;
      e.preventDefault();
      if (!isExpanded(node)) {
        toggleExpand(node);
      } else {
        const rows = visibleRows(row);
        rows[rows.indexOf(row) + 1]?.focus();
      }
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (isBranch(node) && !searching() && expandedState.read().includes(node.id)) {
        toggleExpand(node);
        return;
      }
      const parent = row.closest(".sp-tree-node")?.parentElement?.closest(".sp-tree-node");
      parent?.querySelector<HTMLElement>(":scope > .sp-tree-row")?.focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const rows = visibleRows(row);
      const index = rows.indexOf(row);
      rows[index + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
    }
  };

  const renderNode = (node: TreeItem): Element => {
    const branch = isBranch(node);
    const canDrag = draggable && !node.disabled;
    const row = h(
      "div",
      {
        class: () =>
          cn(
            "sp-tree-row",
            selectedState.read() === node.id && "is-selected",
            node.disabled && "is-disabled",
            dragId() === node.id && "is-dragging",
          ),
        role: "treeitem",
        tabindex: "0",
        "data-node-id": node.id,
        draggable: canDrag ? "true" : undefined,
        "aria-selected": () => (selectedState.read() === node.id ? "true" : "false"),
        "aria-expanded": branch
          ? () => (isExpanded(node) ? "true" : "false")
          : undefined,
        "aria-checked": checkable
          ? branch
            ? () => (isIndeterminate(node) ? "mixed" : isChecked(node) ? "true" : "false")
            : () => (isChecked(node) ? "true" : "false")
          : undefined,
        onclick: () => {
          if (node.disabled) return;
          selectedState.write(node.id);
          if (branch) toggleExpand(node);
        },
        onkeydown: (e: KeyboardEvent) => onRowKeyDown(node, e),
        ondragstart: canDrag
          ? (e: DragEvent) => {
              dragId(node.id);
              setDragId(e, node.id);
            }
          : undefined,
        ondragend: canDrag
          ? (e: DragEvent) => {
              dragId(null);
              clearDropMarks((e.currentTarget as HTMLElement).closest(".sp-tree") ?? document);
            }
          : undefined,
        ondragover: draggable
          ? (e: DragEvent) => {
              const from = dragId() || getDragId(e);
              if (!from || from === node.id) return;
              if (isDescendantId(getItems(), from, node.id)) return;
              e.preventDefault();
              if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
              const pos = dropPosition(e, e.currentTarget as Element, branch);
              const root = (e.currentTarget as HTMLElement).closest(".sp-tree");
              if (root) clearDropMarks(root);
              markDrop(e.currentTarget as HTMLElement, pos);
            }
          : undefined,
        ondragleave: draggable
          ? (e: DragEvent) => {
              const next = e.relatedTarget as Node | null;
              if (next && (e.currentTarget as HTMLElement).contains(next)) return;
              markDrop(e.currentTarget as HTMLElement, null);
            }
          : undefined,
        ondrop: draggable
          ? (e: DragEvent) => {
              e.preventDefault();
              const from = dragId() || getDragId(e);
              const root = (e.currentTarget as HTMLElement).closest(".sp-tree");
              if (root) clearDropMarks(root);
              dragId(null);
              if (!from || from === node.id) return;
              if (isDescendantId(getItems(), from, node.id)) return;
              const position = dropPosition(e, e.currentTarget as Element, branch);
              onMove?.({ fromId: from, toId: node.id, position });
            }
          : undefined,
      },
      [
        branch
          ? h(
              "button",
              {
                type: "button",
                class: "sp-tree-chevron",
                tabindex: "-1",
                "aria-label": () =>
                  isExpanded(node) ? t("collapse")() : t("expand")(),
                onclick: (e: Event) => {
                  e.stopPropagation();
                  if (!searching()) toggleExpand(node);
                },
              },
              CHEVRON_SVG(),
            )
          : h("span", { class: "sp-tree-spacer", "aria-hidden": "true" }),
        checkable
          ? Checkbox({
              class: "sp-tree-checkbox",
              checked: () => isChecked(node),
              indeterminate: () => isIndeterminate(node),
              disabled: node.disabled,
              onCheckedChange: () => toggleCheck(node),
              onclick: (e: Event) => e.stopPropagation(),
            })
          : null,
        node.icon != null && node.icon !== false
          ? h("span", { class: "sp-tree-icon", "aria-hidden": "true" }, node.icon instanceof Node ? node.icon.cloneNode(true) : node.icon)
          : null,
        h("span", { class: "sp-tree-label" }, () => renderLabel(node.label)),
      ],
    );

    return h(
      "div",
      {
        class: () =>
          cn(
            "sp-tree-node",
            isExpanded(node) && "is-expanded",
            visibleSet() !== null && !visibleSet()!.has(node.id) && "is-hidden",
          ),
      },
      [
        row,
        branch
          ? h("div", { class: "sp-tree-children", role: "group" }, node.children!.map(renderNode))
          : null,
      ],
    );
  };

  const searchBar = searchable
    ? h("div", { class: "sp-tree-search" }, [
        SEARCH_SVG(),
        h("input", {
          type: "search",
          class: "sp-tree-input",
          placeholder: () => searchPlaceholder ?? t("search")(),
          "aria-label": () => searchPlaceholder ?? t("search")(),
          "aria-controls": listId,
          value: () => query(),
          oninput: (e: Event) => query((e.target as HTMLInputElement).value),
          onkeydown: (e: KeyboardEvent) => {
            if (e.key === "Escape") {
              query("");
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              (e.currentTarget as HTMLElement)
                .closest(".sp-tree")
                ?.querySelector<HTMLElement>(".sp-tree-row")
                ?.focus();
            }
          },
        }),
      ])
    : null;

  const emptyEl = h(
    "div",
    { class: () => cn("sp-tree-empty", !noMatches() && "is-hidden") },
    empty ?? t("noResults"),
  );

  return h("div", { ...rest, class: mergeClass("sp-tree", cls) }, [
    searchBar,
    h(
      "div",
      { class: "sp-tree-list", role: "tree", id: listId },
      () => getItems().map(renderNode),
    ),
    emptyEl,
  ]);
}
