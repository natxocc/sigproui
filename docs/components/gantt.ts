import type { ComponentPage } from "../page.ts";

export const ganttPage: ComponentPage = {
  id: "gantt",
  title: "Gantt",
  kind: "app",
  description:
    "Timeline view for task boards using the same KanbanColumn[]/KanbanCard[] model. Bars span startDate → dueDate, grouped by column, assignee, priority or label; bars can be dragged and resized (gated by permissions.editCard), progress comes from checklist stats, today is highlighted and dependsOn relationships are drawn as arrows. Can be used standalone or inside Kanban through its view selector.",
  demos: [
    {
      id: "timeline",
      label: "Timeline with editing & dependencies",
      code: `// import { Gantt } from "sigproui/apps";
// import "sigproui/apps.css";
const cols = signal([
  { id: "todo", title: "To do", cards: [
    { id: "spec", title: "Write spec", startDate: "2026-12-21", dueDate: "2026-12-23", priority: "high", assignees: [{ id: "ana", name: "Ana" }], checklist: { done: 1, total: 2 } },
    { id: "build", title: "Build UI", startDate: "2026-12-24", dueDate: "2026-12-30", priority: "urgent", assignees: [{ id: "sam", name: "Sam" }], dependsOn: ["spec"] },
    { id: "docs", title: "Write docs", assignees: [{ id: "ana", name: "Ana" }] },
  ]},
  { id: "done", title: "Done", cards: [
    { id: "kickoff", title: "Kickoff", startDate: "2026-12-18", dueDate: "2026-12-19", priority: "low" },
  ]},
]);

return div({ class: "w-full" }, [
  Gantt({
    columns: cols,
    onColumnsChange: (next) => cols(next),
  }),
]);`,
    },
    {
      id: "kanban-view",
      label: "Integrated in Kanban",
      code: `// import { Kanban } from "sigproui/apps";
// import "sigproui/apps.css";
// Pass a view prop to Kanban to get a Board/Gantt switch in the header.
const cols = signal([
  { id: "todo", title: "To do", cards: [
    { id: "a", title: "Design", startDate: "2026-12-22", dueDate: "2026-12-26", priority: "high", checklist: { done: 1, total: 3 } },
    { id: "b", title: "Develop", startDate: "2026-12-27", dueDate: "2027-01-04", dependsOn: ["a"] },
  ]},
  { id: "done", title: "Done", cards: [] },
]);
const view = signal("board");

return div({ class: "w-full" }, [
  Kanban({
    title: "Project",
    columns: cols,
    draggable: true,
    editable: true,
    view,
    onViewChange: (next) => view(next),
    onMove: (move) => cols(moveKanbanCard(cols(), move)),
    onColumnsChange: (next) => cols(next),
  }),
]);`,
    },
  ],
  props: [
    { name: "columns", type: "KanbanColumn[] | (() => KanbanColumn[])", description: "Tasks as the same columns/cards used by Kanban. Plain array = local state; getter = controlled with onColumnsChange." },
    { name: "onColumnsChange", type: "(next: KanbanColumn[]) => void", description: "Called after moving/resizing bars in controlled mode, with the next board columns." },
    { name: "onCardUpdate", type: "(cardId, patch) => void", description: "Called after a bar drag updates startDate/dueDate." },
    { name: "onCardClick", type: "(card, column, event) => void", description: "Called when a task row or bar is activated (pair with KanbanCardDetail or your own editor)." },
    { name: "editable", type: "boolean", default: "true", description: "Allow moving/resizing bars; still gated per card by permissions.editCard." },
    { name: "permissions", type: "KanbanPermissions", description: "Capability permissions; bar editing uses editCard." },
    { name: "scale", type: '"day" | "week" | "month" | "quarter" | (() => ...)', description: "Timeline scale; plain value seeds, getter controls." },
    { name: "onScaleChange", type: "(scale) => void", description: "Scale selector changed." },
    { name: "groupBy", type: '"column" | "assignee" | "priority" | "label" | (() => ...)', description: "Row grouping mode; plain value seeds, getter controls." },
    { name: "onGroupByChange", type: "(groupBy) => void", description: "Grouping selector changed." },
    { name: "title", type: "Child", description: "Optional title shown in the Gantt toolbar." },
    { name: "class", type: "string | (() => string)", description: "Extra classes for the root element." },
  ],
  events: [
    { name: "onColumnsChange", type: "(next: KanbanColumn[]) => void", description: "Bar move/resize produced next columns." },
    { name: "onCardUpdate", type: "(cardId: string, patch: Partial<KanbanCard>) => void", description: "Card dates changed by dragging/resizing." },
    { name: "onCardClick", type: "(card, column, event) => void", description: "Task row or bar activated." },
  ],
};
