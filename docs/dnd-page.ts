import type { ComponentPage } from "./page.ts";

export const dndPage: ComponentPage = {
  id: "helpers-dnd",
  title: "Drag & drop",
  description:
    "Native HTML5 drag-and-drop helpers shared by Drag, List, Tree and Kanban. createDnd builds the DOM handlers for an item, dropPosition computes before/after/inside, and the reorder helpers return updated arrays/trees without mutating the originals.",
  demos: [
    {
      id: "reorder",
      label: "List & tree moves",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, moveTreeItem, reorderById } from "sigproui";

const flat = signal([
  { id: "a", label: "Design" },
  { id: "b", label: "Build" },
  { id: "c", label: "Ship" },
]);
const tree = signal([
  { id: "root", children: [{ id: "a" }, { id: "b" }] },
  { id: "other" },
]);

return div({ class: "flex flex-col gap-3 items-start" }, [
  div({ class: "flex flex-wrap gap-2" }, [
    Button({
      variant: "outline",
      size: "sm",
      onclick: () => flat(reorderById(flat(), { fromId: "a", toId: "c", position: "after" })),
    }, "reorderById()"),
    Button({
      variant: "outline",
      size: "sm",
      onclick: () => tree(moveTreeItem(tree(), { fromId: "b", toId: "other", position: "inside" })),
    }, "moveTreeItem()"),
  ]),
  p(() => "Flat: " + flat().map((x) => x.label).join(" → ")),
  p(() => "Tree: " + JSON.stringify(tree())),
]);`,
    },
  ],
  props: [
    {
      name: "createDnd(opts)",
      type: "(opts: DndOptions) => Partial<DndHandlers>",
      description:
        "Returns DOM drag handlers for one item. DndOptions: id, canDrag, canDrop, acceptInside, axis (\"x\" | \"y\"), onDragChange, canAccept(fromId, toId), onDrop(move).",
    },
    {
      name: "dropPosition(e, el, allowInside?, axis?)",
      type: "(e: DragEvent, el: Element, allowInside?: boolean, axis?: \"x\" | \"y\") => DropPosition",
      default: 'allowInside = false, axis = "y"',
      description:
        "Computes where the pointer is inside el: \"before\", \"after\" or \"inside\" (inside only when allowInside). Axis \"x\" splits horizontally.",
    },
    {
      name: "reorder(list, from, to)",
      type: "(list: T[], from: number, to: number) => T[]",
      description: "Moves an item by index in a flat list. Returns a new array; invalid/no-op indices return the original.",
    },
    {
      name: "reorderById(list, move)",
      type: "(list: Array<{ id: string }>, move: DragMove) => T[]",
      description: "Moves an item in a flat list using a DragMove ({ fromId, toId, position: \"before\" | \"after\" }).",
    },
    {
      name: "moveTreeItem(items, move)",
      type: "(items: T[], move: DragMove) => T[]",
      description:
        "Applies a DragMove to a nested tree ({ id, children }). position can also be \"inside\" to nest under toId. Returns a new tree.",
    },
    {
      name: "isDescendantId(items, parentId, maybeDescendantId)",
      type: "(items: TreeNodeLike[], parentId: string, maybeDescendantId: string) => boolean",
      description: "True when maybeDescendantId is inside parentId's subtree. Useful for canAccept to block dropping a node into itself.",
    },
    {
      name: "moveKanbanCard(columns, move)",
      type: "(columns: KanbanColumn[], move: KanbanMove) => KanbanColumn[]",
      description:
        "Applies Kanban's onMove payload ({ fromId, toColumnId, toIndex }) to columns. Returns a new board.",
    },
  ],
};
