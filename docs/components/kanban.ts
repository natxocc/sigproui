import type { ComponentPage } from "../page.ts";

export const kanbanPage: ComponentPage = {
  id: "kanban",
  title: "Kanban",
  isNew: true,
  description:
    "Horizontal board of columns with draggable cards. Built on the shared native DnD base (createDnd) used by Drag, List and Tree: drop a card on another to place it before/after, or on empty column space to append. moveKanbanCard() applies moves in one line. With editable: true the board header gains an add-group button and a bulk-rename toggle (all titles become inputs at once), each column gets a delete button and a soft-palette color picker, and columns can be reordered by dragging their headers.",
  demos: [
    {
      id: "board",
      label: "Board with drag and drop",
      code: `// Columns hold cards; drag between columns or reorder within one.
// onMove receives { fromId, toColumnId, toIndex } — moveKanbanCard() applies it.
const columns = signal([
  { id: "todo", title: "To do", cards: [
    { id: "docs", title: "Write Kanban docs", description: "Gallery page and playground demo.", tags: [{ label: "docs", variant: "info" }] },
    { id: "wip", title: "Add WIP limits", avatar: { text: "NL" }, tags: [{ label: "idea", variant: "secondary" }] },
  ]},
  { id: "doing", title: "In progress", cards: [
    { id: "dnd", title: "Polish drop indicators", description: "Cards reuse the shared createDnd() base, same as List and Tree.", tags: [{ label: "ui", variant: "warning" }] },
  ]},
  { id: "done", title: "Done", cards: [
    { id: "layout", title: "Board layout" },
    { id: "helper", title: "moveKanbanCard() helper" },
  ]},
]);

return div({ class: "w-full" }, [
  Kanban({ title: "Sprint board", columns, draggable: true, onMove: (move) => columns(moveKanbanCard(columns(), move)) }),
]);`,
    },
    {
      id: "editable",
      label: "Editable board",
      code: `// editable: true turns the board header into a control strip — "+" adds a group
// and the pencil toggles bulk rename (every title becomes an input at once;
// Enter commits all of them in one change, Escape cancels). Each column gets a
// delete button and a soft-palette color picker; drag headers to reorder. With
// a getter prop the board is controlled: every structural change arrives at
// onColumnsChange with the proposed array.
const cols = signal([
  { id: "todo", title: "To do", cards: [
    { id: "t1", title: "First card", tags: [{ label: "demo", variant: "info" }] },
    { id: "t2", title: "Another one" },
  ]},
  { id: "doing", title: "In progress", cards: [] },
]);

return div({ class: "w-full" }, [
  Kanban({
    title: "Project board",
    columns: cols,
    draggable: true,
    editable: true,
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onColumnsChange: (next) => cols(next),
  }),
]);`,
    },
    {
      id: "static",
      label: "Static board with actions",
      code: `// Without \`draggable\` the board is read-only. Cards compose avatar, tags and a
// footer row for actions; column headers show an automatic card count.
return div({ class: "w-full" }, [
  Kanban({ columns: [
    { id: "backlog", title: "Backlog", cards: [
      { id: "b1", title: "Keyboard support", tags: [{ label: "a11y", variant: "outline" }] },
      { id: "b2", title: "Column reordering", avatar: { text: "SP" } },
    ]},
    { id: "next", title: "Next", cards: [
      { id: "n1", title: "Release 2.2", footer: Button({ variant: "ghost", size: "sm" }, "Open →") },
    ]},
    { id: "shipped", title: "Shipped", color: "#22C55E", cards: [
      { id: "s1", title: "Native DnD base", tags: [{ label: "done", variant: "success" }] },
    ]},
  ] }),
]);`,
    },
  ],
  props: [
    { name: "title", type: "Child", description: "Board title, shown in the board header (left). The header also hosts the editing controls when editable." },
    { name: "columns", type: "KanbanColumn[] | (() => KanbanColumn[])", description: "Columns rendered on the board. Replacing it reactively re-renders the board.", of: [
      { name: "id", type: "string", description: "Stable column id; unique across the whole board." },
      { name: "title", type: "Child", description: "Column header text." },
      { name: "cards", type: "KanbanCard[]", description: "Cards in this column.", of: [
        { name: "id", type: "string", description: "Stable card id used for drag and drop; unique across the whole board." },
        { name: "title", type: "Child", description: "Card title, shown next to the avatar." },
        { name: "description", type: "Child", description: "Muted preview text, clamped to three lines." },
        { name: "tags", type: "Array<string | { label, variant? }>", description: "Small labels rendered as Tag components (same shape as List tags)." },
        { name: "avatar", type: "AvatarProps | Child", description: "Avatar data or a custom node shown before the title." },
        { name: "footer", type: "Child", description: "Extra content at the bottom of the card (actions, progress…)." },
        { name: "disabled", type: "boolean", description: "Card cannot be dragged; dims the card." },
      ] },
      { name: "color", type: "string", description: "Background tint for the column track (any CSS color), rendered as a 15% mix over transparent. The per-column picker offers six soft presets plus a neutral swatch that clears it." },
      { name: "class", type: "string | (() => string)", description: "Extra classes for this column track." },
    ] },
    { name: "draggable", type: "boolean", default: "false", description: "Enables native drag and drop of cards between and within columns." },
    { name: "onMove", type: "(move: { fromId, toColumnId, toIndex }) => void", description: "Called when a card is dropped at a new position. toIndex is the insertion index within the target column after removing the card; apply it with moveKanbanCard()." },
    { name: "editable", type: "boolean", default: "false", description: "Board editing mode: the header gains an add-group button and a bulk-rename toggle (all titles become inputs at once — Enter commits, Escape cancels); each column gets a delete button and a soft-palette color picker; columns can be reordered by dragging headers. With a plain columns array the board manages its own state; with a getter it is controlled." },
    { name: "onColumnsChange", type: "(next: KanbanColumn[]) => void", description: "Called with the proposed columns after any structural edit (editable boards). In controlled mode, apply it to your own source." },
  ],
};