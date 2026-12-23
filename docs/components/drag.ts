import type { ComponentPage } from "../page.ts";

export const dragPage: ComponentPage = {
  id: "drag",
  title: "Drag",
  description:
    "Small drag-and-drop wrapper built on the shared native DnD base. Use reorderById()/moveTreeItem() for one-line updates; Tree and List use the same createDnd() base internally.",
  demos: [
    {
      id: "reorder",
      label: "Reorder cards",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Drag, reorderById } from "sigproui";

const items = signal([
  { id: "a", label: "Design" },
  { id: "b", label: "Build" },
  { id: "c", label: "Ship" },
]);

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:20rem;" }, [
  div({ class: "flex flex-col gap-2" }, () =>
    items().map((item) =>
      Drag(
        {
          id: item.id,
          droppable: true,
          onDrop: (move) => items(reorderById(items(), move)),
          class: "sp-card",
        },
        div({ style: "padding:.75rem 1rem; user-select:none;" }, "☰  " + item.label),
      ),
    ),
  ),
  p({ class: "demo-desc" }, () => "Order: " + items().map((x) => x.label).join(" → ")),
]);`,
    },
  ],
  content: {
    type: "Child",
    description: "Element(s) made draggable and/or a drop target; passed positionally after the props object.",
  },
  props: [
    { name: "id", type: "string", description: "Id of this draggable/droppable item." },
    { name: "draggable", type: "boolean", default: "true", description: "Enables dragging." },
    { name: "droppable", type: "boolean", default: "false", description: "Enables dropping on this item." },
    { name: "acceptInside", type: "boolean", default: "false", description: "Allows the inside drop position (useful for tree-like targets)." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables drag and drop." },
    { name: "onDrop", type: "(move: { fromId, toId, position }) => void", description: "Called when another item is dropped on this one. position is \"before\", \"after\" or \"inside\"." },
  ],
};
