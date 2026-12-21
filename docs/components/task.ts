import type { ComponentPage } from "../page.ts";

export const taskPage: ComponentPage = {
  id: "task",
  title: "Task",
  description:
    "Task row built from native components: a Checkbox toggles the status (pending | in-progress | done), a string title is edited with Input, assignees can be picked with Combobox, tags render as Tag, subtasks render with List, and due/reminder dates are formatted with Intl.",
  demos: [
    {
      id: "basic",
      label: "Tasks",
      code: `const tasks = [
  { title: "Write docs", status: "in-progress", due: new Date(), assignees: ["Ana"], tags: ["docs"] },
  { title: "Ship release", status: "done", assignees: ["Luis", "Marta"], tags: ["release"] },
  { title: "Review code", status: "pending" },
];

return div({ class: "flex flex-col gap-2" }, tasks.map((task) => Task(task)));`,
    },
    {
      id: "editable-title",
      label: "Editable title",
      code: `const title = signal("Write docs");

return Task({
  title,
  onTitleChange: (v) => title(v),
});`,
    },
    {
      id: "assignees",
      label: "Assignees with Combobox",
      code: `const people = signal(["Ana"]);

return Task({
  title: "Write docs",
  assignees: people,
  assigneeOptions: [
    { value: "Ana", label: "Ana" },
    { value: "Luis", label: "Luis" },
    { value: "Marta", label: "Marta" },
  ],
  onAssigneesChange: (next) => people(next),
});`,
    },
    {
      id: "subtasks",
      label: "With subtasks",
      code: `return Task({
  title: "Plan release",
  status: "in-progress",
  subtasks: [
    { id: "1", title: "Draft outline" },
    { id: "2", title: "Collect feedback" },
  ],
});`,
    },
  ],
  props: [
    { name: "title", type: "Child | (() => Child)", description: "Task title. A string/number is edited inline with Input (onTitleChange fires on each edit); any other content renders as-is." },
    { name: "status", type: '"pending" | "in-progress" | "done" | (() => …)', default: '"pending"', description: "Task status. The checkbox reflects done; unchecking goes back to pending." },
    { name: "due", type: "Date | string | null | (() => …)", description: "Due date, formatted with Intl." },
    { name: "assignees", type: "string[] | (() => string[])", description: "Assignee names, shown comma-separated (or as the Combobox value when assigneeOptions is set)." },
    { name: "assigneeOptions", type: "ComboboxItem[]", description: "Options for the assignees Combobox ({ value, label, disabled? }). When set, assignees render as a multiple Combobox instead of plain text." },
    { name: "tags", type: "Array<string | { label, variant? }>", description: "Tags rendered as Tag chips (same shape as List tags)." },
    { name: "subtasks", type: "ListItem[]", description: "Subtasks rendered with List." },
    { name: "reminder", type: "boolean | (() => boolean)", description: "Shows a reminder indicator." },
    { name: "reminderAt", type: "Date | string | (() => …)", description: "Reminder time, appended to the indicator." },
  ],
  events: [
    { name: "onStatusChange", type: "(status: TaskStatus) => void", description: "Called when the checkbox toggles the status." },
    { name: "onTitleChange", type: "(title: string) => void", description: "Called on every title edit (when the title is text)." },
    { name: "onAssigneesChange", type: "(assignees: string[]) => void", description: "Called with the new assignee list when picked in the Combobox." },
  ],
};
