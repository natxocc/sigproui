import type { ComponentPage } from "../page.ts";

export const dragPage: ComponentPage = {
  id: "drag",
  title: "Drag",
  isNew: true,
  description:
    "Small drag-and-drop wrapper built on the shared DnD helpers. Use it for custom reorderable blocks; Tree, List and DataTable also use the same base.",
  demos: [
    {
      id: "reorder",
      label: "Reorder cards",
      code: `const items = signal([
  { id: "a", label: "Design" },
  { id: "b", label: "Build" },
  { id: "c", label: "Ship" },
]);

const onDrop = ({ fromId, toId, position }) => {
  const next = items().slice();
  const from = next.findIndex((x) => x.id === fromId);
  const toBase = next.findIndex((x) => x.id === toId);
  if (from < 0 || toBase < 0) return;
  const [moved] = next.splice(from, 1);
  let to = position === "before" ? toBase : toBase + 1;
  if (from < to) to -= 1;
  next.splice(to, 0, moved);
  items(next);
};

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:20rem;" }, () =>
  items().map((item) =>
    Drag(
      { id: item.id, droppable: true, onDrop, class: "sp-card" },
      div({ style: "padding:.6rem .8rem;" }, item.label),
    ),
  ),
);`,
    },
  ],
  props: [
    { name: "id", type: "string", description: "Id of this draggable/droppable item." },
    { name: "draggable", type: "boolean", default: "true", description: "Enables dragging." },
    { name: "droppable", type: "boolean", default: "false", description: "Enables dropping on this item." },
    { name: "acceptInside", type: "boolean", default: "false", description: "Allows the inside drop position (useful for tree-like targets)." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables drag and drop." },
    { name: "onDrop", type: "(move: { fromId, toId, position }) => void", description: "Called when another item is dropped on this one. position is \"before\", \"after\" or \"inside\"." },
  ],
};
