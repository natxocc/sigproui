import type { ComponentPage } from "../page.ts";

export const kanbanPage: ComponentPage = {
  id: "kanban",
  title: "Kanban",
  kind: "app",
  description:
    "Horizontal board of columns with draggable cards, built on the shared native DnD base (createDnd) plus a long-press touch drag fallback. Cards support labels, assignees (KanbanUser records with id/name/avatar/props), dates, type, estimate, checklist, comments/attachments, covers, avatars and activity history. Optional search/filter toolbar, sorting (manual/title/priority/due), swimlanes (assignee/priority/label), per-column WIP limits, collapsible columns, keyboard card moving and edge auto-scroll. With editable: true each column has a rich quick-add composer, clicking a card or its edit action opens the built-in full card editor (KanbanCardDetail) wired to the board, cards can be duplicated/archived/deleted, and columns have an actions menu. archivable: true adds archive/restore; selectable: true adds bulk actions; undoable: true adds undo/redo. permissions maps app roles to capabilities (add/edit/delete/move card, columns, archive, bulk, comments). batch: true keeps a baseline, shows Save/Discard in the board bar and calls onSave({ columns, baseline, changes }) with a net delta computed by diffKanbanBoards() — optional autoSave and onDirtyChange are supported; requests always stay in the app. moveKanbanCard(), addKanbanCard(), updateKanbanCard(), removeKanbanCard(), duplicateKanbanCard(), sortKanbanCards() and addKanbanActivity() apply changes immutably.",
  demos: [
    {
      id: "board",
      label: "Board with drag and drop",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Kanban, moveKanbanCard } from "sigproui/apps";
// import "sigproui/apps.css";

// Columns hold cards; drag between columns or reorder within one.
// onMove receives { fromId, toColumnId, toIndex } — moveKanbanCard() applies it.
// Cards can carry Deck-like metadata: assignees, dueDate, priority, checklist,
// comments/attachments counters and cover images.
const columns = signal([
  { id: "todo", title: "To do", cards: [
    { id: "docs", title: "Write Kanban docs", description: "Gallery page and playground demo.", tags: [{ label: "docs", variant: "info" }], dueDate: "2026-12-30", priority: "medium", checklist: { done: 1, total: 3 } },
    { id: "wip", title: "Add WIP limits", avatar: { text: "NL" }, tags: [{ label: "idea", variant: "secondary" }], assignees: [{ text: "NL" }, { text: "SP" }] },
  ]},
  { id: "doing", title: "In progress", cards: [
    { id: "dnd", title: "Polish drop indicators", description: "Cards reuse the shared createDnd() base, same as List and Tree.", tags: [{ label: "ui", variant: "warning" }], dueDate: "2026-12-22", priority: "high", comments: 4, attachments: 2, checklist: [{ label: "Keyboard", done: true }, { label: "Touch" }] },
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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Kanban, moveKanbanCard } from "sigproui/apps";
// import "sigproui/apps.css";

// editable: true adds "+ Add card" in each column and hover actions to edit
// (inline title, Enter/Escape), delete (with confirmation) or archive cards.
// The board header gains "+", bulk-rename and an archive dialog (archivable).
// Each column header has a ⋯ menu: rename, edit WIP limit, duplicate, archive
// cards, archive column and delete. Color picker and drag reordering remain.
// On touch devices, long-press a card and drag to move it.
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
    archivable: true,
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onColumnsChange: (next) => cols(next),
  }),
]);`,
    },
    {
      id: "advanced",
      label: "Advanced board: bulk actions, undo, sorting & swimlanes",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Kanban, moveKanbanCard } from "sigproui/apps";
// import "sigproui/apps.css";

// editable opens the built-in full card editor on click/edit; selectable adds
// checkboxes + bulk actions (move, label, priority, archive, delete);
// undoable adds undo/redo; sortable adds a toolbar sort selector; swimlanes
// groups the board into lanes by assignee, priority or label. With a plain
// columns array the board applies moves itself; with a signal use onMove.
const cols = signal([
  { id: "todo", title: "To do", cards: [
    { id: "a", title: "Fix login", type: "bug", priority: "urgent", estimate: 3, tags: [{ label: "backend", variant: "error" }], assignees: [{ text: "Ana" }] },
    { id: "b", title: "Write docs", type: "story", priority: "medium", estimate: 2, assignees: [{ text: "Sam" }] },
  ]},
  { id: "done", title: "Done", cards: [] },
]);

return div({ class: "w-full" }, [
  Kanban({
    title: "Team board",
    columns: cols,
    draggable: true,
    editable: true,
    selectable: true,
    undoable: true,
    sortable: true,
    swimlanes: "assignee",
    currentUser: { text: "You", alt: "You" },
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onColumnsChange: (next) => cols(next),
  }),
]);`,
    },
    {
      id: "batch-users",
      label: "Users, roles & batch persistence",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Kanban, moveKanbanCard } from "sigproui/apps";
// import "sigproui/apps.css";

// users are app-owned KanbanUser records with id/name/avatar/extra props;
// permissions are capabilities mapped from the current role (backend still
// enforces real security). batch: true shows Save/Discard only while dirty and
// hands onSave the final columns, baseline and net delta to persist in one
// request/transaction. autoSave is optional.
const users = [
  { id: "u1", name: "Ana", src: "/avatars/ana.png" },
  { id: "u2", name: "Sam", presence: "online" },
];
const role = "editor"; // map your auth role to capabilities
const permissions = {
  editCard: role !== "viewer",
  moveCard: role !== "viewer",
  deleteCard: role === "admin",
  addCard: role !== "viewer",
  bulk: role !== "viewer",
  manageColumns: role !== "viewer",
  archive: role !== "viewer",
  comments: role !== "viewer",
};
const cols = signal([
  { id: "todo", title: "To do", cards: [
    { id: "a", title: "Fix login", type: "bug", priority: "urgent", assignees: [users[0]] },
  ]},
  { id: "done", title: "Done", cards: [] },
]);

return div({ class: "w-full" }, [
  Kanban({
    title: "Team board",
    columns: cols,
    draggable: true,
    editable: true,
    selectable: true,
    sortable: true,
    users,
    currentUser: users[1],
    permissions,
    batch: true,
    onDirtyChange: (dirty) => console.log("dirty", dirty),
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onSave: async ({ changes }) => {
      // Your single batch request / SQL transaction here:
      await fetch("/api/boards/1/batch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ changes }),
      });
    },
    onColumnsChange: (next) => cols(next),
  }),
]);`,
    },
    {
      id: "filters",
      label: "Search, filters, WIP & collapse",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Kanban, moveKanbanCard } from "sigproui/apps";
// import "sigproui/apps.css";

// searchable adds a text search; filterable adds label/assignee/priority/due
// selects. Both can be controlled with query/filters + onChange callbacks.
// wipLimit shows count/limit and blocks drops into full columns; collapsible
// adds per-column collapse buttons. Dragging near edges auto-scrolls.
const cols = signal([
  { id: "todo", title: "To do", wipLimit: 3, cards: [
    { id: "a", title: "Write docs", tags: [{ label: "docs", variant: "info" }], assignees: [{ text: "NL" }], dueDate: "2026-12-30", priority: "high" },
    { id: "b", title: "Fix filters", tags: [{ label: "bug", variant: "error" }], assignees: [{ text: "SP" }], dueDate: "2026-12-20", priority: "urgent" },
  ]},
  { id: "doing", title: "In progress", wipLimit: 2, cards: [
    { id: "c", title: "Polish keyboard move", tags: [{ label: "a11y", variant: "outline" }], priority: "medium" },
  ]},
  { id: "done", title: "Done", cards: [] },
]);
const query = signal("");
const filters = signal({});

return div({ class: "flex flex-col gap-2 w-full" }, [
  Kanban({
    title: "Filtered board",
    columns: cols,
    draggable: true,
    editable: true,
    searchable: true,
    filterable: true,
    collapsible: true,
    query,
    onQueryChange: (value) => query(value),
    filters,
    onFiltersChange: (value) => filters(value),
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onColumnsChange: (next) => cols(next),
  }),
  p({ class: "demo-desc" }, () => "query = " + (query() || "(empty)") + " · filters = " + JSON.stringify(filters())),
]);`,
    },
    {
      id: "detail",
      label: "Card detail (Deck-style)",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import {
//   Kanban,
//   KanbanCardDetail,
//   moveKanbanCard,
//   removeKanbanCard,
//   updateKanbanCard,
// } from "sigproui/apps";
// import "sigproui/apps.css";

// onCardClick opens KanbanCardDetail for the selected card. Fields (title,
// description, labels, assignees, priority, due date, cover), checklist CRUD,
// attachments and comments all flow through updateKanbanCard(); Delete removes it.
const cols = signal([
  { id: "todo", title: "To do", cards: [
    {
      id: "deck",
      title: "Design Deck-style detail",
      description: "A **Markdown** description with a cover, labels, assignees, due date and an interactive checklist.",
      tags: [{ label: "design", variant: "info" }, { label: "chat", variant: "secondary" }],
      assignees: [{ text: "NL" }, { text: "SP" }],
      dueDate: "2026-12-24",
      priority: "urgent",
      comments: [
        { author: { text: "SP", alt: "Sam" }, text: "Looks great — check the filters too.", time: "10:12" },
      ],
      attachments: [{ name: "kanban-spec.pdf", size: 128000, href: "#" }],
      checklist: [
        { label: "Cover image", done: true },
        { label: "Checklist toggles", done: false },
        { label: "Delete action", done: false },
      ],
    },
    { id: "simple", title: "Second card", description: "Click to inspect it.", priority: "low" },
  ]},
  { id: "doing", title: "In progress", cards: [] },
]);
const selectedId = signal(null);
const selectedCard = () => cols().flatMap((col) => col.cards ?? []).find((card) => card.id === selectedId());

return div({ class: "w-full" }, [
  Kanban({
    title: "Deck board",
    columns: cols,
    draggable: true,
    editable: true,
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onColumnsChange: (next) => cols(next),
    onCardClick: (card) => selectedId(card.id),
  }),
  KanbanCardDetail({
    card: selectedCard,
    open: () => selectedId() !== null,
    onOpenChange: (open) => { if (!open) selectedId(null); },
    currentUser: { text: "You", alt: "You" },
    onUpdate: (patch) => {
      const id = selectedId();
      if (id) cols(updateKanbanCard(cols(), id, patch));
    },
    onDelete: () => {
      const id = selectedId();
      if (!id) return;
      cols(removeKanbanCard(cols(), id));
      selectedId(null);
    },
  }),
]);`,
    },
    {
      id: "static",
      label: "Static board with actions",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Kanban } from "sigproui/apps";
// import { Button } from "sigproui";
// import "sigproui/apps.css";
// import "sigproui/apps.css";

// Without \`draggable\` the board is read-only. Cards compose avatar, tags and a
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
        { name: "description", type: "Child", description: "Muted preview text, clamped to three lines (plain or Markdown inside KanbanCardDetail)." },
        { name: "tags", type: "Array<string | { label, variant? }>", description: "Small labels rendered as Tag components (same shape as List tags)." },
        { name: "avatar", type: "AvatarProps | Child", description: "Avatar data or a custom node shown before the title." },
        { name: "assignees", type: "KanbanUser[]", description: "Multiple assignees rendered as an overlapping AvatarGroup. KanbanUser = AvatarProps + id? + name?, preserving your DB user id and extra props for filters/swimlanes/pickers." },
        { name: "dueDate", type: "Date | string | number", description: "Due date shown with a calendar icon; overdue dates are highlighted in the error colour." },
        { name: "priority", type: '"low" | "medium" | "high" | "urgent"', description: "Priority dot/label in the card metadata row." },
        { name: "checklist", type: "KanbanChecklist | KanbanChecklistItem[]", description: "Summary { done, total } or full item list ({ id?, label, done? }); renders a progress count and an interactive checklist in KanbanCardDetail when onUpdate is provided." },
        { name: "comments", type: "number | KanbanComment[]", description: "Comment count shown on the card, or full list ({ id?, author?, text, time?, edited? }) rendered with Markdown and editable (add/edit/delete) in KanbanCardDetail." },
        { name: "attachments", type: "number | KanbanAttachment[]", description: "Attachment count shown on the card, or full list of FileItem entries ({ name, size?, mime?, href? }) rendered and editable in KanbanCardDetail." },
        { name: "cover", type: "string", description: "Cover image URL rendered at the top of the card (and in KanbanCardDetail)." },
        { name: "type", type: '"task" | "bug" | "story" | "epic"', description: "Card kind badge; editable in KanbanCardDetail." },
        { name: "estimate", type: "number", description: "Story points / estimate shown on the card and edited in KanbanCardDetail." },
        { name: "startDate", type: "Date | string | number", description: "Start date edited in KanbanCardDetail." },
        { name: "parentId", type: "string", description: "Parent card id (hierarchy metadata)." },
        { name: "dependsOn", type: "string[]", description: "Ids of cards this card depends on." },
        { name: "activity", type: "KanbanActivity[]", description: "Activity/history trail ({ text, time?, author? }) shown in KanbanCardDetail; moveKanbanCard() and addKanbanActivity() can append entries." },
        { name: "footer", type: "Child", description: "Extra content at the bottom of the card (actions, progress…)." },
        { name: "disabled", type: "boolean", description: "Card cannot be dragged; dims the card." },
        { name: "archived", type: "boolean", description: "Hides the card from active columns; shown in the archive dialog when archivable is enabled." },
      ] },
      { name: "color", type: "string", description: "Background tint for the column track (any CSS color), rendered as a 15% mix over transparent. The per-column picker offers six soft presets plus a neutral swatch that clears it." },
      { name: "wipLimit", type: "number", description: "Maximum card count; the counter shows count/limit (warning at full, error when over) and card drops that would exceed it are rejected." },
      { name: "archived", type: "boolean", description: "Hides the column from the board; can be restored from the archive dialog." },
      { name: "class", type: "string | (() => string)", description: "Extra classes for this column track." },
    ] },
    { name: "draggable", type: "boolean", default: "false", description: "Enables drag and drop of cards between and within columns (native DnD on desktop, long-press touch drag on mobile), auto-scroll near edges and keyboard moving with Shift+Arrow keys while a card is focused." },
    { name: "onMove", type: "(move: { fromId, toColumnId, toIndex }) => void", description: "Called when a card is dropped or moved with the keyboard. toIndex is the insertion index within the target column after removing the card; apply it with moveKanbanCard()." },
    { name: "onCardClick", type: "(card, column, event) => void", description: "Called when a card is clicked or activated with Enter/Space. Pair with KanbanCardDetail; cards become focusable buttons." },
    { name: "searchable", type: "boolean", default: "false", description: "Shows a search input in the board toolbar; filters cards by title, description, labels and assignees." },
    { name: "filterable", type: "boolean", default: "false", description: "Shows label, assignee, priority and due-date filters in the board toolbar, plus a Clear filters button when active." },
    { name: "query", type: "string | (() => string)", description: "Search text (controlled getter; plain string acts as seed)." },
    { name: "filters", type: "object | (() => object)", description: "Active filters { label?, assignee?, priority?, due?: 'overdue' | 'today' | 'week' } (controlled getter; plain object acts as seed)." },
    { name: "collapsible", type: "boolean", default: "false", description: "Adds a collapse/expand button to each column header; collapsed columns shrink to a narrow rail." },
    { name: "archivable", type: "boolean", default: "false", description: "Enables archive/restore for cards and columns, archive buttons in card actions and column menu, and an archive dialog in the board header." },
    { name: "confirmDelete", type: "boolean", default: "true", description: "Ask for confirmation before deleting a card or column (also available on KanbanCardDetail)." },
    { name: "cardEditor", type: "boolean", default: "editable", description: "Built-in full card editor: clicking a card or its edit action opens KanbanCardDetail wired to the board (updates, delete, comments, attachments/upload, activity). Set false to keep the legacy inline title editor." },
    { name: "currentUser", type: "KanbanUser", description: "Author attached to new comments in the built-in editor." },
    { name: "users", type: "KanbanUser[] | (() => KanbanUser[])", description: "App-owned user list for the detail assignee picker (no fetching or user management inside Kanban)." },
    { name: "permissions", type: "KanbanPermissions", description: "Capability-based permissions mapped from your roles: editCard/addCard/deleteCard/moveCard/archive (boolean or per-card/column predicate), bulk, comments, manageColumns, createColumn, deleteColumn. Defaults to all true." },
    { name: "batch", type: "boolean", default: "false", description: "Batch mode: keeps a baseline snapshot, tracks dirty state and shows Save/Discard in the board header bar. No requests are made internally." },
    { name: "onSave", type: "(payload: KanbanSavePayload) => void | Promise<void>", description: "Batch save callback receiving { columns, baseline, changes } where changes is the net delta from diffKanbanBoards(). A rejected promise keeps the board dirty and shows the error/Retry." },
    { name: "autoSave", type: "boolean | number", default: "false", description: "Optional batch auto-save; true uses ~800 ms debounce, a number sets the delay in ms." },
    { name: "onDirtyChange", type: "(dirty: boolean) => void", description: "Notifies when batch dirty state changes." },
    { name: "onDiscard", type: "() => void", description: "Called when the user discards batch changes back to the baseline." },
    { name: "onCardUpdate", type: "(cardId, patch) => void", description: "Called after a patch is applied by the built-in card editor." },
    { name: "onUpload", type: "(files: File[]) => FileItem[] | Promise<FileItem[]>", description: "Optional upload handler used by the built-in card editor attachments section." },
    { name: "onFileDrop", type: "(files: File[], columnId: string) => void", description: "Files dropped onto a column body (editable boards)." },
    { name: "selectable", type: "boolean", default: "false", description: "Adds card checkboxes, a select-all control and a bulk action bar: move to column, add label, set priority, archive, delete and clear." },
    { name: "sortable", type: "boolean", default: "false", description: "Adds a toolbar sort selector (manual, title, priority, due date). Sorting reorders cards in the board state so it persists through onColumnsChange." },
    { name: "undoable", type: "boolean", default: "false", description: "Shows undo/redo buttons in the board header and records board edits (including moves) in a 50-step internal history." },
    { name: "swimlanes", type: '"assignee" | "priority" | "label" | "none" | (() => ...)', description: "Renders the board grouped into swimlanes; with the prop set a toolbar selector lets the user switch grouping at runtime." },
    { name: "onSwimlanesChange", type: "(by) => void", description: "Swimlane grouping changed from the toolbar selector." },
    { name: "view", type: '"board" | "gantt" | (() => ...)', description: "Optional view mode. When provided, a Board/Gantt selector appears in the header and Gantt() renders the same columns; date drags flow through onColumnsChange/onCardUpdate and batch/diff." },
    { name: "onViewChange", type: '(view: "board" | "gantt") => void', description: "View selector changed." },
    { name: "editable", type: "boolean", default: "false", description: "Board editing mode: rich quick-add card composer per column (title + description), built-in full card editor, duplicate/delete/archive card actions, board header add-group and bulk-rename controls, column actions menu (rename, WIP limit, duplicate, archive cards/column, delete), color picker and column reordering. With a plain columns array the board manages its own state (and applies moves automatically); with a getter it is controlled." },
    { name: "onColumnsChange", type: "(next: KanbanColumn[]) => void", description: "Called with the proposed columns after any structural, card or bulk edit. In controlled mode, apply it to your own source." },
  ],
  events: [
    { name: "onMove", type: "(move: KanbanMove) => void", description: "Card dropped or keyboard-moved to a new position; apply with moveKanbanCard()." },
    { name: "onCardClick", type: "(card: KanbanCard, column: KanbanColumn, event: MouseEvent | KeyboardEvent) => void", description: "Card activated; open KanbanCardDetail or your own dialog (takes precedence over the built-in card editor for normal clicks)." },
    { name: "onCardUpdate", type: "(cardId: string, patch: Partial<KanbanCard>) => void", description: "Built-in card editor applied a patch." },
    { name: "onSave", type: "(payload: KanbanSavePayload) => void | Promise<void>", description: "Batch mode save request; payload contains the final columns, baseline and net changes." },
    { name: "onDirtyChange", type: "(dirty: boolean) => void", description: "Batch dirty state changed." },
    { name: "onSwimlanesChange", type: "(by: KanbanSwimlaneBy | 'none') => void", description: "Swimlane grouping selector changed." },
    { name: "onViewChange", type: '(view: "board" | "gantt") => void', description: "Board/Gantt view selector changed." },
    { name: "onQueryChange", type: "(query: string) => void", description: "Search text changed in the toolbar." },
    { name: "onFiltersChange", type: "(filters: KanbanFilters) => void", description: "A toolbar filter changed; the argument is the complete next filter object." },
    { name: "onColumnsChange", type: "(next: KanbanColumn[]) => void", description: "Proposed columns after add/edit/delete/reorder operations." },
  ],
};
