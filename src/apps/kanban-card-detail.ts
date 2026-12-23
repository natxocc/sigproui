import { h, signal } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { readProp } from "../core/props.ts";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";
import { formatDate } from "../lang/format.ts";
import { Avatar, AvatarGroup } from "../components/avatar.ts";
import { FileChip } from "../components/_file-chip.ts";
import { Button } from "../components/button.ts";
import { Checkbox } from "../components/checkbox.ts";
import { DatePicker } from "../components/date-picker.ts";
import { Field } from "../components/field.ts";
import { FileUpload } from "../components/file-upload.ts";
import { Input, Textarea } from "../components/input.ts";
import { Icon } from "../components/icon.ts";
import { Markdown } from "../components/markdown.ts";
import { Select } from "../components/select.ts";
import { Spinner } from "../components/spinner.ts";
import { Tag } from "../components/tag.ts";
import { Tooltip } from "../components/tooltip.ts";
import { Winbox } from "../components/winbox.ts";
import type { WinboxProps } from "../components/winbox.ts";
import type { ListTagInput } from "../components/list.ts";
import type { FileItem } from "../components/_file-chip.ts";
import { uid } from "../primitives/dom.ts";
import {
  kanbanAttachmentsCount,
  kanbanChecklistStats,
  kanbanCommentsCount,
  kanbanDependsOnCycle,
  kanbanUserAvatar,
  kanbanUserKey,
  kanbanUserName,
  type KanbanActivity,
  type KanbanCard,
  type KanbanCardType,
  type KanbanChecklistItem,
  type KanbanComment,
  type KanbanPriority,
  type KanbanUser,
} from "./kanban-model.ts";

export interface KanbanCardDetailProps {
  /** Card to show; accepts a getter for reactive updates while open. */
  card?: PropValue<KanbanCard | null | undefined>;
  /** Controlled open state (or plain seed for uncontrolled). */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  /** Called with field patches. When present, fields become editable. */
  onUpdate?: (patch: Partial<KanbanCard>) => void;
  /** Force read-only even when `onUpdate` is provided (default true). */
  editable?: PropValue<boolean>;
  /** Allow the Delete action (default true when `onDelete` is provided). */
  canDelete?: PropValue<boolean>;
  /** Allow adding/editing/deleting comments (default true when editable). */
  canComment?: PropValue<boolean>;
  /** Called when the Delete button is pressed; the dialog closes after it. */
  onDelete?: () => void;
  /** Ask for a second confirmation click before deleting (default true). */
  confirmDelete?: boolean;
  /** Author attached to new comments (user record from your app). */
  currentUser?: KanbanUser;
  /** Optional users available in the assignee picker (app-owned). */
  users?: PropValue<KanbanUser[]>;
  /** Optional all cards, used to pick dependencies (`dependsOn`). */
  cards?: PropValue<KanbanCard[]>;
  /** Optional upload handler for attachments. Receives the picked files and
   * returns the attachment items to store; without it, file metadata is added. */
  onUpload?: (files: File[]) => FileItem[] | Promise<FileItem[]>;
  /** Extra footer content next to the Delete action. */
  footer?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const textOf = (value: Child | undefined): string => {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map((v) => textOf(v as Child)).join(" ");
  if (typeof value === "function") {
    try {
      return textOf(value() as Child);
    } catch {
      return "";
    }
  }
  if (typeof Node !== "undefined" && value instanceof Node) {
    return (value.textContent ?? "").trim();
  }
  return "";
};

const parseDueDate = (value: Date | string | number | undefined): Date | null => {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dateInputValue = (value: Date | string | number | undefined): string => {
  const date = parseDueDate(value);
  if (!date) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const priorityLabel = (priority: KanbanPriority): (() => string) => {
  const key =
    priority === "low"
      ? "ig.priorityLow"
      : priority === "medium"
        ? "ig.priorityMedium"
        : priority === "high"
          ? "ig.priorityHigh"
          : "ig.priorityUrgent";
  return t(key);
};

const tagLabel = (tag: ListTagInput): string =>
  typeof tag === "string" ? tag : textOf(tag.label);

const renderTag = (tag: ListTagInput): Element =>
  typeof tag === "string"
    ? Tag({}, tag)
    : Tag({ variant: tag.variant }, tag.label);

const COMMENT_SVG = (): Element =>
  h(
    "svg",
    {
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
    h("path", {
      d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    }),
  );

const tip = (
  trigger: Element,
  label: Child,
  side: "top" | "bottom" | "left" | "right" = "top",
): Element => Tooltip({ trigger, side }, label);

interface DetailControls {
  comment: () => string;
  setComment: (value: string) => void;
  assignee: () => string;
  setAssignee: (value: string) => void;
  label: () => string;
  setLabel: (value: string) => void;
  checklist: () => string;
  setChecklist: (value: string) => void;
  commentEditIndex: () => number | null;
  setCommentEditIndex: (value: number | null) => void;
  commentEditDraft: () => string;
  setCommentEditDraft: (value: string) => void;
  uploading: () => boolean;
  setUploading: (value: boolean) => void;
}

const inlineAdd = (
  placeholder: Child,
  get: () => string,
  set: (value: string) => void,
  onAdd: () => void,
): Element => {
  const input = Input({
    class: "ig-kanban-detail-inline-input",
    type: "text",
    placeholder,
    value: () => get(),
    oninput: (event: Event) => set((event.target as HTMLInputElement).value),
    onkeydown: (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      onAdd();
    },
  });
  return h("div", { class: "ig-kanban-detail-inline-add" }, [
    input,
    tip(
      Button(
        {
          variant: "ghost",
          size: "icon",
          "aria-label": t("ig.add"),
          onclick: onAdd,
        },
        Icon({ name: "plus", size: "sm" }),
      ),
      t("ig.add"),
    ),
  ]);
};

const detailBody = (
  card: KanbanCard | null | undefined,
  options: {
    onUpdate?: (patch: Partial<KanbanCard>) => void;
    canEdit: boolean;
    canComment: boolean;
    controls: DetailControls;
    currentUser?: KanbanUser;
    users?: KanbanUser[];
    cards?: KanbanCard[];
    onUpload?: (files: File[]) => FileItem[] | Promise<FileItem[]>;
  },
): Element => {
  const {
    onUpdate,
    canEdit,
    canComment,
    controls,
    currentUser,
    users,
    cards,
    onUpload,
  } = options;
  const canManageComments = canEdit && canComment;
  if (!card) return h("div", { class: "ig-kanban-detail" });

  const stats = kanbanChecklistStats(card.checklist);
  const due = parseDueDate(card.dueDate);
  const attachmentCount = kanbanAttachmentsCount(card);
  const commentCount = kanbanCommentsCount(card);
  const assignees = card.assignees ?? [];
  const tags = card.tags ?? [];
  const attachments: FileItem[] = Array.isArray(card.attachments) ? card.attachments : [];
  const comments: KanbanComment[] = Array.isArray(card.comments) ? card.comments : [];

  const meta: Child[] = [];
  if (card.type && card.type !== "task") {
    const variant =
      card.type === "bug"
        ? "error"
        : card.type === "story"
          ? "success"
          : card.type === "epic"
            ? "info"
            : "outline";
    meta.push(
      tip(
        Tag(
          {
            variant,
            class: "ig-kanban-card-type",
            "data-type": card.type,
          },
          t(`ig.cardType_${card.type}`),
        ),
        t("ig.cardType"),
      ),
    );
  }
  if (card.estimate != null) {
    meta.push(
      tip(
        h(
          "span",
          { class: "ig-kanban-card-meta-item" },
          [Icon({ name: "list", size: 14 }), `${card.estimate} ${t("ig.points")()}`],
        ),
        t("ig.estimate"),
      ),
    );
  }
  if (card.priority) {
    meta.push(
      tip(
        h(
          "span",
          {
            class: "ig-kanban-card-meta-item ig-kanban-card-priority",
            "data-priority": card.priority,
          },
          priorityLabel(card.priority),
        ),
        t("ig.priority"),
      ),
    );
  }
  if (due) {
    meta.push(
      tip(
        h(
          "span",
          {
            class: () =>
              cn(
                "ig-kanban-card-meta-item ig-kanban-card-due",
                due.getTime() < Date.now() && "is-overdue",
              ),
          },
          [Icon({ name: "calendar", size: 14 }), formatDate(due)],
        ),
        t("ig.dueDate"),
      ),
    );
  }
  if (assignees.length > 0) {
    meta.push(
      tip(
        h(
          "span",
          {
            class: "ig-kanban-card-meta-item ig-kanban-card-assignees",
          },
          AvatarGroup(
            {},
            ...assignees.map((assignee) => Avatar({ ...assignee })),
          ),
        ),
        t("ig.assignees"),
      ),
    );
  }
  if (attachmentCount > 0) {
    meta.push(
      tip(
        h(
          "span",
          { class: "ig-kanban-card-meta-item" },
          [Icon({ name: "paperclip", size: 14 }), String(attachmentCount)],
        ),
        t("ig.attachments"),
      ),
    );
  }
  if (commentCount > 0) {
    meta.push(
      tip(
        h("span", { class: "ig-kanban-card-meta-item" }, [
          COMMENT_SVG(),
          String(commentCount),
        ]),
        t("ig.comments"),
      ),
    );
  }

  const sections: Child[] = [];
  if (card.cover) {
    sections.push(
      h("div", { class: "ig-kanban-detail-cover" }, [
        h("img", { src: card.cover, alt: "", loading: "lazy" }),
      ]),
    );
  }
  if (meta.length > 0) {
    sections.push(h("div", { class: "ig-kanban-detail-meta" }, meta));
  }

  if (canEdit) {
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, t("ig.title")),
        Input({
          class: "ig-kanban-detail-title-input",
          type: "text",
          value: () => textOf(card.title),
          onchange: (event: Event) => {
            const value = (event.target as HTMLInputElement).value.trim();
            if (value && value !== textOf(card.title)) onUpdate?.({ title: value });
          },
        }),
      ]),
    );
  }

  if (canEdit) {
    const prioritySelect = Select({
      items: [
        { value: "", label: "—" },
        ...(["low", "medium", "high", "urgent"] as KanbanPriority[]).map(
          (priority) => ({ value: priority, label: priorityLabel(priority)() }),
        ),
      ],
      value: () => card.priority ?? "",
      onValueChange: (value: string) =>
        onUpdate?.({ priority: value ? (value as KanbanPriority) : undefined }),
      size: "sm",
      class: "ig-kanban-detail-select ig-kanban-detail-priority",
      "aria-label": t("ig.priority"),
    });
    const dateField = (
      field: "startDate" | "dueDate",
      placeholderKey: string,
    ): Element => {
      const readDate = (): Date | null =>
        parseDueDate(card[field]);
      return h("div", { class: "ig-kanban-detail-date" }, [
        DatePicker({
          value: readDate,
          onValueChange: (date: Date) => onUpdate?.({ [field]: date }),
          placeholder: t(placeholderKey)(),
          size: "sm",
          class: "ig-kanban-detail-datepicker",
          "aria-label": t(placeholderKey),
        }),
        () =>
          readDate()
            ? tip(
                Button(
                  {
                    variant: "ghost",
                    size: "icon",
                    class: "ig-kanban-detail-date-clear",
                    "aria-label": t("ig.clearDate"),
                    onclick: () => onUpdate?.({ [field]: undefined }),
                  },
                  Icon({ name: "x", size: "sm" }),
                ),
                t("ig.clearDate"),
              )
            : null,
      ]);
    };
    const dueInput = dateField("dueDate", "ig.dueDate");
    const coverInput = Input({
      class: "ig-kanban-detail-field-input",
      type: "url",
      placeholder: t("ig.cover"),
      value: () => card.cover ?? "",
      onchange: (event: Event) => {
        const value = (event.target as HTMLInputElement).value.trim();
        onUpdate?.({ cover: value || undefined });
      },
    });
    const typeSelect = Select({
      items: (["task", "bug", "story", "epic"] as KanbanCardType[]).map((type) => ({
        value: type,
        label: t(`ig.cardType_${type}`)(),
      })),
      value: () => card.type ?? "task",
      onValueChange: (value: string) =>
        onUpdate?.({
          type: value === "task" ? undefined : (value as KanbanCardType),
        }),
      size: "sm",
      class: "ig-kanban-detail-select ig-kanban-detail-type",
      "aria-label": t("ig.cardType"),
    });
    const startInput = dateField("startDate", "ig.startDate");
    const estimateInput = Input({
      class: "ig-kanban-detail-field-input",
      type: "number",
      min: "0",
      step: "1",
      placeholder: t("ig.estimate"),
      value: () => (card.estimate != null ? String(card.estimate) : ""),
      onchange: (event: Event) => {
        const raw = (event.target as HTMLInputElement).value.trim();
        const value = raw === "" ? undefined : Number(raw);
        onUpdate?.({
          estimate: value != null && Number.isFinite(value) ? value : undefined,
        });
      },
    });
    sections.push(
      h("div", { class: "ig-kanban-detail-fields" }, [
        Field(
          { label: t("ig.cardType"), class: "ig-kanban-detail-field" },
          typeSelect,
        ),
        Field(
          { label: t("ig.priority"), class: "ig-kanban-detail-field" },
          prioritySelect,
        ),
        Field(
          { label: t("ig.startDate"), class: "ig-kanban-detail-field" },
          startInput,
        ),
        Field(
          { label: t("ig.dueDate"), class: "ig-kanban-detail-field" },
          dueInput,
        ),
        Field(
          { label: t("ig.estimate"), class: "ig-kanban-detail-field" },
          estimateInput,
        ),
        Field(
          {
            label: t("ig.cover"),
            class: "ig-kanban-detail-field ig-kanban-detail-field--wide",
          },
          coverInput,
        ),
      ]),
    );
  }

  const addLabel = (): void => {
    const name = controls.label().trim();
    if (!name) return;
    if (!tags.some((tag) => tagLabel(tag) === name)) {
      onUpdate?.({ tags: [...tags, name] });
    }
    controls.setLabel("");
  };
  if (canEdit || tags.length > 0) {
    const children: Child[] = [];
    if (tags.length > 0) {
      children.push(
        h(
          "div",
          { class: "ig-kanban-detail-tags" },
          tags.map((tag, index) =>
            canEdit
              ? h("span", { class: "ig-kanban-detail-tag" }, [
                  renderTag(tag),
                  tip(
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "ig-kanban-detail-remove",
                        "aria-label": t("ig.removeFile", { name: tagLabel(tag) }),
                        onclick: () =>
                          onUpdate?.({ tags: tags.filter((_, i) => i !== index) }),
                      },
                      Icon({ name: "x", size: "sm" }),
                    ),
                    t("ig.removeFile", { name: tagLabel(tag) }),
                  ),
                ])
              : renderTag(tag),
          ),
        ),
      );
    }
    if (canEdit) {
      children.push(
        inlineAdd(t("ig.label"), controls.label, controls.setLabel, addLabel),
      );
    }
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, t("ig.labels")),
        ...children,
      ]),
    );
  }

  const addAssignee = (): void => {
    const name = controls.assignee().trim();
    if (!name) return;
    if (!assignees.some((a) => (a.text ?? a.alt ?? "") === name)) {
      onUpdate?.({ assignees: [...assignees, { text: name, alt: name }] });
    }
    controls.setAssignee("");
  };
  if (canEdit || assignees.length > 0) {
    const children: Child[] = [];
    if (assignees.length > 0) {
      children.push(
        h(
          "div",
          { class: "ig-kanban-detail-assignees" },
          assignees.map((assignee, index) => {
      const name = kanbanUserName(assignee);
      return h("span", { class: "ig-kanban-detail-assignee" }, [
              Avatar({ ...kanbanUserAvatar(assignee), size: assignee.size ?? "sm" }),
              h("span", { class: "ig-kanban-detail-assignee-name" }, name),
              canEdit
                ? tip(
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "ig-kanban-detail-remove",
                        "aria-label": t("ig.removeFile", { name }),
                        onclick: () =>
                          onUpdate?.({
                            assignees: assignees.filter((_, i) => i !== index),
                          }),
                      },
                      Icon({ name: "x", size: "sm" }),
                    ),
                    t("ig.removeFile", { name }),
                  )
                : null,
            ]);
          }),
        ),
      );
    }
    if (canEdit) {
      if (users && users.length > 0) {
        const available = users.filter(
          (user) =>
            !assignees.some(
              (assignee) => kanbanUserKey(assignee) === kanbanUserKey(user),
            ),
        );
        children.push(
          Select({
            items: available.map((user) => {
              const key = kanbanUserKey(user);
              return { value: key, label: kanbanUserName(user) || key };
            }),
            value: () => null,
            onValueChange: (key: string) => {
              const found = users.find((user) => kanbanUserKey(user) === key);
              if (!found) return;
              onUpdate?.({ assignees: [...assignees, found] });
            },
            placeholder: t("ig.addAssignee")(),
            size: "sm",
            class: "ig-kanban-detail-assignee-select",
            "aria-label": t("ig.addAssignee"),
          }),
        );
      } else {
        children.push(
          inlineAdd(
            t("ig.assignee"),
            controls.assignee,
            controls.setAssignee,
            addAssignee,
          ),
        );
      }
    }
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, t("ig.assignees")),
        ...children,
      ]),
    );
  }

  const dependsOn = card.dependsOn ?? [];
  if (canEdit || dependsOn.length > 0) {
    const cardOptions = cards ?? [];
    const byId = new Map(cardOptions.map((entry) => [entry.id, entry]));
    const available = cardOptions.filter(
      (entry) =>
        entry.id !== card.id &&
        !dependsOn.includes(entry.id) &&
        !kanbanDependsOnCycle(cardOptions, card.id, entry.id),
    );
    const children: Child[] = [];
    if (dependsOn.length > 0) {
      children.push(
        h(
          "div",
          { class: "ig-kanban-detail-tags" },
          dependsOn.map((depId, index) => {
            const target = byId.get(depId);
            const label = target ? textOf(target.title) || target.id : depId;
            return h("span", { class: "ig-kanban-detail-tag" }, [
              Tag({ variant: "outline" }, label),
              canEdit
                ? tip(
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "ig-kanban-detail-remove",
                        "aria-label": t("ig.removeDependency", { name: label }),
                        onclick: () =>
                          onUpdate?.({
                            dependsOn: dependsOn.filter((_, i) => i !== index),
                          }),
                      },
                      Icon({ name: "x", size: "sm" }),
                    ),
                    t("ig.removeDependency", { name: label }),
                  )
                : null,
            ]);
          }),
        ),
      );
    } else if (canEdit) {
      children.push(
        h("span", { class: "ig-kanban-detail-empty" }, t("ig.noDependencies")),
      );
    }
    if (canEdit && available.length > 0) {
      children.push(
        Select({
          items: available.map((entry) => ({
            value: entry.id,
            label: textOf(entry.title) || entry.id,
          })),
          value: () => null,
          onValueChange: (depId: string) => {
            if (!depId || dependsOn.includes(depId)) return;
            onUpdate?.({ dependsOn: [...dependsOn, depId] });
          },
          placeholder: t("ig.addDependency")(),
          size: "sm",
          class: "ig-kanban-detail-dependency-select",
          "aria-label": t("ig.addDependency"),
        }),
      );
    }
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, t("ig.dependencies")),
        ...children,
      ]),
    );
  }

  const hasDescription = card.description != null && card.description !== false;
  if (canEdit) {
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, t("ig.description")),
        Textarea({
          class: "ig-kanban-detail-description-input",
          rows: 4,
          placeholder: t("ig.noDescription"),
          value: () => textOf(card.description),
          onchange: (event: Event) => {
            const value = (event.target as HTMLTextAreaElement).value;
            if (value !== textOf(card.description)) onUpdate?.({ description: value });
          },
        }),
      ]),
    );
  } else {
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, t("ig.description")),
        hasDescription
          ? h(
              "div",
              { class: "ig-kanban-detail-description" },
              typeof card.description === "string"
                ? Markdown({ content: card.description })
                : card.description,
            )
          : h("p", { class: "ig-kanban-detail-empty" }, t("ig.noDescription")),
      ]),
    );
  }

  const checklist = card.checklist;
  const checklistItems: KanbanChecklistItem[] = Array.isArray(checklist) ? checklist : [];
  const updateChecklist = (next: KanbanChecklistItem[]): void => {
    onUpdate?.({ checklist: next.length > 0 ? next : undefined });
  };
  const addChecklistItem = (): void => {
    const label = controls.checklist().trim();
    if (!label) return;
    updateChecklist([...checklistItems, { label, done: false }]);
    controls.setChecklist("");
  };
  if (
    checklistItems.length > 0 ||
    stats ||
    (canEdit && (checklist === undefined || Array.isArray(checklist)))
  ) {
    const children: Child[] = [];
    if (checklistItems.length > 0) {
      children.push(
        h(
          "div",
          { class: "ig-kanban-detail-checklist" },
          checklistItems.map((item, index) =>
            h("div", { class: "ig-kanban-detail-check-item" }, [
              Checkbox({
                checked: item.done === true,
                disabled: !canEdit,
                onCheckedChange: canEdit
                  ? (checked: boolean) =>
                      updateChecklist(
                        checklistItems.map((entry, i) =>
                          i === index ? { ...entry, done: checked } : entry,
                        ),
                      )
                  : undefined,
              }),
              canEdit
                ? Input({
                    class: "ig-kanban-detail-check-input",
                    type: "text",
                    value: () => textOf(item.label),
                    onchange: (event: Event) => {
                      const value = (event.target as HTMLInputElement).value.trim();
                      if (!value) return;
                      const next = checklistItems.slice();
                      next[index] = { ...item, label: value };
                      updateChecklist(next);
                    },
                  })
                : h(
                    "span",
                    { class: () => cn(item.done && "is-done") },
                    item.label,
                  ),
              canEdit
                ? h("span", { class: "ig-kanban-detail-check-actions" }, [
                    tip(
                      Button(
                        {
                          variant: "ghost",
                          size: "icon",
                          class: "ig-kanban-detail-remove",
                          disabled: index === 0,
                          "aria-label": t("ig.moveUp"),
                          onclick: () => {
                            if (index === 0) return;
                            const next = checklistItems.slice();
                            const [moved] = next.splice(index, 1);
                            next.splice(index - 1, 0, moved!);
                            updateChecklist(next);
                          },
                        },
                        Icon({ name: "arrow-up", size: "sm" }),
                      ),
                      t("ig.moveUp"),
                    ),
                    tip(
                      Button(
                        {
                          variant: "ghost",
                          size: "icon",
                          class: "ig-kanban-detail-remove",
                          disabled: index === checklistItems.length - 1,
                          "aria-label": t("ig.moveDown"),
                          onclick: () => {
                            if (index === checklistItems.length - 1) return;
                            const next = checklistItems.slice();
                            const [moved] = next.splice(index, 1);
                            next.splice(index + 1, 0, moved!);
                            updateChecklist(next);
                          },
                        },
                        Icon({ name: "arrow-down", size: "sm" }),
                      ),
                      t("ig.moveDown"),
                    ),
                    tip(
                      Button(
                        {
                          variant: "ghost",
                          size: "icon",
                          class: "ig-kanban-detail-remove",
                          "aria-label": t("ig.removeFile", { name: textOf(item.label) }),
                          onclick: () =>
                            updateChecklist(
                              checklistItems.filter((_, i) => i !== index),
                            ),
                        },
                        Icon({ name: "trash-2", size: "sm", class: "ig-kanban-trash" }),
                      ),
                      t("ig.removeFile", { name: textOf(item.label) }),
                    ),
                  ])
                : null,
            ]),
          ),
        ),
      );
    } else if (stats) {
      children.push(
        h("span", { class: "ig-kanban-detail-count" }, `${stats.done}/${stats.total}`),
      );
    }
    if (canEdit && (checklist === undefined || Array.isArray(checklist))) {
      children.push(
        inlineAdd(
          t("ig.addChecklistItem"),
          controls.checklist,
          controls.setChecklist,
          addChecklistItem,
        ),
      );
    }
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, [
          t("ig.checklist"),
          checklistItems.length > 0
            ? h(
                "span",
                { class: "ig-kanban-detail-count" },
                `${checklistItems.filter((i) => i.done).length}/${checklistItems.length}`,
              )
            : null,
        ]),
        ...children,
      ]),
    );
  }

  if (canEdit || attachments.length > 0 || attachmentCount > 0) {
    const children: Child[] = [];
    if (attachments.length > 0) {
      children.push(
        h(
          "div",
          { class: "ig-kanban-detail-attachments" },
          attachments.map((file, index) =>
            h("div", { class: "ig-kanban-detail-attachment" }, [
              FileChip({ variant: "chip", file }),
              canEdit
                ? tip(
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "ig-kanban-detail-remove",
                        "aria-label": t("ig.removeFile", { name: file.name }),
                        onclick: () =>
                          onUpdate?.({
                            attachments: attachments.filter((_, i) => i !== index),
                          }),
                      },
                      Icon({ name: "x", size: "sm" }),
                    ),
                    t("ig.removeFile", { name: file.name }),
                  )
                : null,
            ]),
          ),
        ),
      );
    } else if (attachmentCount > 0) {
      children.push(
        h("span", { class: "ig-kanban-detail-empty" }, String(attachmentCount)),
      );
    }
    if (canEdit) {
      const uploadFiles = (files: File[]): void => {
        if (files.length === 0) return;
        if (onUpload) {
          controls.setUploading(true);
          Promise.resolve(onUpload(files))
            .then((added) => {
              if (added && added.length > 0) {
                onUpdate?.({ attachments: [...attachments, ...added] });
              }
            })
            .catch(() => {})
            .finally(() => {
              controls.setUploading(false);
            });
          return;
        }
        onUpdate?.({
          attachments: [
            ...attachments,
            ...files.map((file) => ({
              name: file.name,
              size: file.size,
              mime: file.type,
            })),
          ],
        });
      };
      children.push(
        h("div", { class: "ig-kanban-detail-upload" }, [
          FileUpload({
            hideList: true,
            multiple: true,
            label: t("ig.addAttachment")(),
            disabled: () => controls.uploading(),
            onPick: uploadFiles,
            class: "ig-kanban-detail-uploader",
          }),
          () =>
            controls.uploading()
              ? h("span", { class: "ig-kanban-detail-uploading" }, [
                  Spinner({ size: "sm" }),
                  t("ig.uploading"),
                ])
              : null,
        ]),
      );
    }
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, [
          t("ig.attachments"),
          attachmentCount > 0
            ? h("span", { class: "ig-kanban-detail-count" }, String(attachmentCount))
            : null,
        ]),
        ...children,
      ]),
    );
  }

  const addComment = (): void => {
    const text = controls.comment().trim();
    if (!text) return;
    onUpdate?.({
      comments: [
        ...comments,
        { id: uid("ig-kanban-comment"), author: currentUser, text, time: new Date() },
      ],
    });
    controls.setComment("");
  };
  if (canManageComments || comments.length > 0 || commentCount > 0) {
    const children: Child[] = [];
    if (comments.length > 0) {
      children.push(
        h(
          "div",
          { class: "ig-kanban-detail-comments" },
          comments.map((comment, index) => {
            const author = comment.author;
            const authorData =
              author != null && author !== false && !isChildArg(author)
                ? (author as KanbanUser)
                : null;
            const authorName = authorData ? kanbanUserName(authorData) : "";
            const time =
              comment.time instanceof Date
                ? formatDate(comment.time, undefined, true)
                : comment.time;
            const editing = controls.commentEditIndex() === index;
            const updateComments = (next: KanbanComment[]): void =>
              onUpdate?.({ comments: next });
            return h("div", { class: "ig-kanban-detail-comment" }, [
              authorData
                ? Avatar({
                    ...kanbanUserAvatar(authorData),
                    size: authorData.size ?? "sm",
                  })
                : author != null && author !== false
                  ? h(
                      "span",
                      { class: "ig-kanban-detail-comment-author" },
                      author as Child,
                    )
                  : null,
              h("div", { class: "ig-kanban-detail-comment-body" }, [
                h("div", { class: "ig-kanban-detail-comment-head" }, [
                  authorName
                    ? h(
                        "span",
                        { class: "ig-kanban-detail-comment-name" },
                        authorName,
                      )
                    : null,
                  time != null && time !== false
                    ? h("span", { class: "ig-kanban-detail-comment-time" }, time)
                    : null,
                  canManageComments && !editing
                    ? h("span", { class: "ig-kanban-detail-comment-actions" }, [
                        tip(
                          Button(
                            {
                              variant: "ghost",
                              size: "icon",
                              class: "ig-kanban-detail-remove",
                              "aria-label": t("ig.edit"),
                              onclick: () => {
                                controls.setCommentEditIndex(index);
                                controls.setCommentEditDraft(textOf(comment.text));
                              },
                            },
                            Icon({ name: "pencil", size: "sm" }),
                          ),
                          t("ig.edit"),
                        ),
                        tip(
                          Button(
                            {
                              variant: "ghost",
                              size: "icon",
                              class: "ig-kanban-detail-remove",
                              "aria-label": t("ig.delete"),
                              onclick: () =>
                                updateComments(comments.filter((_, i) => i !== index)),
                            },
                            Icon({ name: "trash-2", size: "sm", class: "ig-kanban-trash" }),
                          ),
                          t("ig.delete"),
                        ),
                      ])
                    : null,
                ]),
                editing
                  ? h("div", { class: "ig-kanban-detail-comment-edit" }, [
                      Textarea({
                        class: "ig-kanban-detail-comment-input",
                        rows: 2,
                        value: () => controls.commentEditDraft(),
                        oninput: (event: Event) =>
                          controls.setCommentEditDraft(
                            (event.target as HTMLTextAreaElement).value,
                          ),
                      }),
                      h("span", { class: "ig-kanban-detail-comment-actions" }, [
                        Button(
                          {
                            variant: "outline",
                            size: "sm",
                            onclick: () => {
                              const value = controls.commentEditDraft().trim();
                              if (value) {
                                updateComments(
                                  comments.map((entry, i) =>
                                    i === index
                                      ? { ...entry, text: value, edited: true }
                                      : entry,
                                  ),
                                );
                              }
                              controls.setCommentEditIndex(null);
                              controls.setCommentEditDraft("");
                            },
                          },
                          t("ig.save"),
                        ),
                        Button(
                          {
                            variant: "ghost",
                            size: "sm",
                            onclick: () => {
                              controls.setCommentEditIndex(null);
                              controls.setCommentEditDraft("");
                            },
                          },
                          t("ig.cancel"),
                        ),
                      ]),
                    ])
                  : h(
                      "div",
                      { class: "ig-kanban-detail-comment-text" },
                      typeof comment.text === "string"
                        ? Markdown({ content: comment.text })
                        : comment.text,
                    ),
              ]),
            ]);
          }),
        ),
      );
    } else if (commentCount > 0) {
      children.push(
        h(
          "span",
          { class: "ig-kanban-detail-empty" },
          `${commentCount} ${t("ig.comments")()}`,
        ),
      );
    }
    if (canManageComments) {
      children.push(
        h("div", { class: "ig-kanban-detail-comment-form" }, [
          Textarea({
            class: "ig-kanban-detail-comment-input",
            rows: 2,
            placeholder: t("ig.addComment"),
            value: () => controls.comment(),
            oninput: (event: Event) =>
              controls.setComment((event.target as HTMLTextAreaElement).value),
          }),
          Button(
            {
              variant: "outline",
              size: "sm",
              onclick: addComment,
            },
            t("ig.addComment"),
          ),
        ]),
      );
    }
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, [
          t("ig.comments"),
          commentCount > 0
            ? h("span", { class: "ig-kanban-detail-count" }, String(commentCount))
            : null,
        ]),
        ...children,
      ]),
    );
  }

  const activity: KanbanActivity[] = Array.isArray(card.activity) ? card.activity : [];
  if (activity.length > 0) {
    sections.push(
      h("div", { class: "ig-kanban-detail-section" }, [
        h("h3", { class: "ig-kanban-detail-label" }, [
          t("ig.activity"),
          h("span", { class: "ig-kanban-detail-count" }, String(activity.length)),
        ]),
        h(
          "div",
          { class: "ig-kanban-detail-activity" },
          activity
            .slice()
            .reverse()
            .map((entry) => {
              const time =
                entry.time instanceof Date
                  ? formatDate(entry.time, undefined, true)
                  : entry.time;
              const author =
                entry.author != null &&
                entry.author !== false &&
                !isChildArg(entry.author)
                  ? kanbanUserName(entry.author as KanbanUser)
                  : "";
              return h("div", { class: "ig-kanban-detail-activity-entry" }, [
                h("span", { class: "ig-kanban-detail-activity-text" }, [
                  author ? h("strong", { class: "ig-kanban-detail-activity-author" }, author) : null,
                  entry.text,
                ]),
                time != null && time !== false
                  ? h("span", { class: "ig-kanban-detail-comment-time" }, time)
                  : null,
              ]);
            }),
        ),
      ]),
    );
  }

  return h("div", { class: "ig-kanban-detail" }, sections);
};

/**
 * KanbanCardDetail — dialog with a card's editable metadata, labels,
 * assignees, cover, description (Markdown), checklist CRUD, attachments,
 * comments and delete action. Pair it with `Kanban.onCardClick`:
 *
 *   const selected = signal<KanbanCard | null>(null);
 *   Kanban({ columns, onCardClick: (card) => selected(card) });
 *   KanbanCardDetail({
 *     card: selected,
 *     open: () => selected() !== null,
 *     onOpenChange: (open) => { if (!open) selected(null); },
 *     onUpdate: (patch) => columns(updateKanbanCard(columns(), selected()!.id, patch)),
 *     onDelete: () => columns(removeKanbanCard(columns(), selected()!.id)),
 *   })
 */
export function KanbanCardDetail(props: KanbanCardDetailProps): Element {
  const {
    card,
    open,
    onOpenChange,
    onUpdate,
    editable,
    canDelete,
    canComment,
    onDelete,
    confirmDelete = true,
    currentUser,
    users,
    cards,
    onUpload,
    footer,
    class: cls,
    ...rest
  } = props;
  const state = useStateValue<boolean>(open, false, onOpenChange);
  const getCard = (): KanbanCard | null | undefined => readProp(card);
  const canEditNow = (): boolean =>
    readProp(editable) !== false && typeof onUpdate === "function";
  const canCommentNow = (): boolean => readProp(canComment) !== false;
  const canDeleteNow = (): boolean => readProp(canDelete) !== false;
  const pendingDelete = signal(false);

  const commentDraft = useStateValue<string>(undefined, "");
  const assigneeDraft = useStateValue<string>(undefined, "");
  const labelDraft = useStateValue<string>(undefined, "");
  const checklistDraft = useStateValue<string>(undefined, "");
  const commentEditIndex = useStateValue<number | null>(undefined, null);
  const commentEditDraft = useStateValue<string>(undefined, "");
  const uploading = useStateValue<boolean>(undefined, false);
  const controls: DetailControls = {
    comment: commentDraft.read,
    setComment: commentDraft.write,
    assignee: assigneeDraft.read,
    setAssignee: assigneeDraft.write,
    label: labelDraft.read,
    setLabel: labelDraft.write,
    checklist: checklistDraft.read,
    setChecklist: checklistDraft.write,
    commentEditIndex: commentEditIndex.read,
    setCommentEditIndex: commentEditIndex.write,
    commentEditDraft: commentEditDraft.read,
    setCommentEditDraft: commentEditDraft.write,
    uploading: uploading.read,
    setUploading: uploading.write,
  };

  const hasFooter = () => (typeof onDelete === "function" && canDeleteNow()) || footer != null;
  const footerNode = () => {
    if (!hasFooter()) return null;
    return [
        ...(onDelete && canDeleteNow()
          ? [
              ...(pendingDelete()
                ? [
                    Button(
                      {
                        variant: "outline",
                        size: "sm",
                        onclick: () => pendingDelete(false),
                      },
                      t("ig.cancel"),
                    ),
                  ]
                : []),
              Button(
                {
                  variant: "error",
                  size: "sm",
                  onclick: () => {
                    if (confirmDelete && !pendingDelete()) {
                      pendingDelete(true);
                      return;
                    }
                    pendingDelete(false);
                    onDelete();
                    state.write(false);
                  },
                },
                pendingDelete() ? t("ig.confirmDelete") : t("ig.delete"),
              ),
            ]
          : []),
        footer ?? null,
    ];
  };

  return Winbox(
    {
      ...(rest as Partial<WinboxProps>),
      open: state.read,
      onOpenChange: (value: boolean) => {
        if (!value) pendingDelete(false);
        state.write(value);
      },
      class: mergeClass("ig-kanban-detail-dialog", cls),
      title: () => {
        const current = getCard();
        return current?.title != null && current.title !== false
          ? current.title
          : t("ig.cardDetails")();
      },
      footer: footerNode,
      defaultSize: { width: 560, height: 640 },
      minWidth: 320,
      minHeight: 240,
    },
    () =>
      detailBody(getCard(), {
        onUpdate,
        canEdit: canEditNow(),
        canComment: canCommentNow(),
        controls,
        currentUser,
        users: readProp(users) ?? [],
        cards: readProp(cards) ?? [],
        onUpload,
      }),
  );
}
