import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";
import { cva } from "../core/variants.ts";
import { readProp } from "../core/props.ts";
import { t } from "../lang/index.ts";
import { formatDate as formatDateLocale } from "../lang/format.ts";
import { Checkbox } from "./checkbox.ts";
import { Input } from "./input.ts";
import { Tag } from "./tag.ts";
import { Combobox } from "./combobox.ts";
import type { ComboboxItem } from "./combobox.ts";
import { List } from "./list.ts";
import type { ListItem, ListTagInput } from "./list.ts";

export type TaskStatus = "pending" | "in-progress" | "done";

export interface TaskProps {
  /** Title (Child). A string/number is edited inline with Input. */
  title?: PropValue<Child>;
  /** Status. Default "pending". */
  status?: PropValue<TaskStatus>;
  /** Called when the status changes (checkbox). */
  onStatusChange?: (status: TaskStatus) => void;
  /** Called on every title edit (when the title is text). */
  onTitleChange?: (title: string) => void;
  /** Due date (Date | string | null), formatted with Intl. */
  due?: PropValue<Date | string | null>;
  /** Assignees (names). */
  assignees?: PropValue<string[]>;
  /** Options for the assignees Combobox. When set, assignees render as a
   *  multiple Combobox instead of plain text. */
  assigneeOptions?: ComboboxItem[];
  /** Called with the new assignee list (Combobox selection). */
  onAssigneesChange?: (assignees: string[]) => void;
  /** Tags rendered as Tag chips. */
  tags?: ListTagInput[];
  /** Subtasks rendered with List. */
  subtasks?: ListItem[];
  /** Shows a reminder indicator. */
  reminder?: PropValue<boolean>;
  /** Reminder time, appended to the indicator. */
  reminderAt?: PropValue<Date | string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const taskStyles = cva("sp-task", {
  variants: {
    status: {
      pending: "sp-task--pending",
      "in-progress": "sp-task--in-progress",
      done: "sp-task--done",
    },
  },
  defaultVariants: { status: "pending" },
});

const statusVariant = (s: TaskStatus): "secondary" | "info" | "success" =>
  s === "in-progress" ? "info" : s === "done" ? "success" : "secondary";

const statusLabelKey = (s: TaskStatus): string =>
  s === "in-progress" ? "sp.task.status.inProgress" : s === "done" ? "sp.task.status.done" : "sp.task.status.pending";

const formatDate = (v: Date | string, withTime = false): string =>
  formatDateLocale(v instanceof Date ? v : new Date(v), undefined, withTime);

const renderTag = (tag: ListTagInput): Element =>
  typeof tag === "string" ? Tag({}, tag) : Tag({ variant: tag.variant }, tag.label);

/**
 * Task — task row built from native components: Checkbox toggles the status,
 * a text title is edited with Input, assignees can be picked with Combobox,
 * tags render as Tag chips and subtasks with List.
 *
 *   Task({
 *     title: "Write docs",
 *     status: "in-progress",
 *     due: new Date(),
 *     assignees: ["Ana"],
 *     tags: ["docs"],
 *   })
 */
export function Task(props: TaskProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TaskProps; }
  const {
    title,
    status,
    onStatusChange,
    onTitleChange,
    due,
    assignees,
    assigneeOptions,
    onAssigneesChange,
    tags,
    subtasks,
    reminder,
    reminderAt,
    class: cls,
    ...rest
  } = props as TaskProps;

  // Status: controlled via prop getter or internal signal (onStatusChange).
  const statusState = useStateValue<TaskStatus>(status, "pending", onStatusChange);
  const currentStatus = (): TaskStatus => statusState.read();

  // Title: a string/number is editable through Input; anything else renders
  // as content.
  const initialTitle = readProp(title);
  const titleIsText = typeof initialTitle === "string" || typeof initialTitle === "number";
  const titleState = useStateValue<string>(
    titleIsText ? (title as PropValue<string>) : undefined,
    titleIsText ? String(initialTitle) : "",
    onTitleChange,
  );

  // Checkbox: checked when done, indeterminate while in-progress.
  const checkbox = Checkbox({
    checked: () => currentStatus() === "done",
    indeterminate: () => currentStatus() === "in-progress",
    onCheckedChange: (v: boolean) => statusState.write(v ? "done" : "pending"),
  });

  // Status label: variant and text follow the status reactively.
  const statusTag = Tag(
    { variant: () => statusVariant(currentStatus()) },
    () => t(statusLabelKey(currentStatus()))(),
  );

  // Title: Input when the title is text, otherwise the given content.
  const titleEl = (): Element | null => {
    const raw = readProp(title);
    if (raw === undefined || raw === null) return null;
    if (!titleIsText) return h("div", { class: "sp-task-title" }, raw as Child);
    return Input({
      value: () => titleState.read(),
      oninput: (e: Event) => titleState.write((e.target as HTMLInputElement).value),
    });
  };

  // Meta row: due, assignees (Combobox when options are given), tags, reminder.
  const metaEl = (): Element | null => {
    const d = readProp(due);
    const names = readProp(assignees);
    const showReminder = readProp(reminder);
    const at = readProp(reminderAt);
    const row: Child[] = [
      d ? h("span", { class: "sp-task-due" }, formatDate(d)) : null,
      assigneeOptions
        ? Combobox({
            multiple: true,
            items: assigneeOptions,
            value: () => names ?? [],
            onValueChange: (next: string[]) => onAssigneesChange?.(next),
            placeholder: t("sp.assignees")(),
            size: "sm",
          })
        : names && names.length
          ? h("span", { class: "sp-task-assignees" }, names.join(", "))
          : null,
      tags && tags.length ? h("div", { class: "sp-task-tags" }, tags.map(renderTag)) : null,
      showReminder
        ? h("span", { class: "sp-task-reminder" }, [
            t("sp.task.reminder")(),
            at ? ` · ${formatDate(at, true)}` : null,
          ])
        : null,
    ].filter((c) => c != null) as Child[];
    return row.length ? h("div", { class: "sp-task-meta" }, row) : null;
  };

  return h("div", { ...rest, class: mergeClass(taskStyles({ status: () => currentStatus() }), cls) }, [
    h("div", { class: "sp-task-header" }, [
      checkbox,
      titleEl(),
      statusTag,
    ].filter((c) => c != null) as Child[]),
    () => metaEl(),
    subtasks && subtasks.length ? List({ items: subtasks }) : null,
    ...children,
  ]);
}
