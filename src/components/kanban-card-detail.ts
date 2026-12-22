import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { readProp } from "../core/props.ts";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { formatFileSize } from "../core/format.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";
import { formatDate } from "../lang/format.ts";
import { Avatar, AvatarGroup } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Button } from "./button.ts";
import { Checkbox } from "./checkbox.ts";
import { Dialog } from "./dialog.ts";
import { Icon } from "./icon.ts";
import { Markdown } from "./markdown.ts";
import { Tag } from "./tag.ts";
import type { ListTagInput } from "./list.ts";
import type { FileItem } from "./_file-chip.ts";
import {
  kanbanAttachmentsCount,
  kanbanChecklistStats,
  kanbanCommentsCount,
  type KanbanCard,
  type KanbanChecklistItem,
  type KanbanComment,
  type KanbanPriority,
} from "./kanban.ts";

export interface KanbanCardDetailProps {
  /** Card to show; accepts a getter for reactive updates while open. */
  card?: PropValue<KanbanCard | null | undefined>;
  /** Controlled open state (or plain seed for uncontrolled). */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  /** Called with field patches. When present, fields become editable. */
  onUpdate?: (patch: Partial<KanbanCard>) => void;
  /** Force read-only even when `onUpdate` is provided (default true). */
  editable?: boolean;
  /** Called when the Delete button is pressed; the dialog closes after it. */
  onDelete?: () => void;
  /** Ask for a second confirmation click before deleting (default true). */
  confirmDelete?: boolean;
  /** Author attached to new comments (Avatar data). */
  currentUser?: AvatarProps;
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
      ? "sp.priorityLow"
      : priority === "medium"
        ? "sp.priorityMedium"
        : priority === "high"
          ? "sp.priorityHigh"
          : "sp.priorityUrgent";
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

interface DetailControls {
  comment: () => string;
  setComment: (value: string) => void;
  assignee: () => string;
  setAssignee: (value: string) => void;
  label: () => string;
  setLabel: (value: string) => void;
  checklist: () => string;
  setChecklist: (value: string) => void;
}

const inlineAdd = (
  placeholder: Child,
  get: () => string,
  set: (value: string) => void,
  onAdd: () => void,
): Element => {
  const input = h("input", {
    class: "sp-input sp-kanban-detail-inline-input",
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
  return h("div", { class: "sp-kanban-detail-inline-add" }, [
    input,
    Button(
      {
        variant: "ghost",
        size: "icon",
        "aria-label": t("sp.add"),
        title: t("sp.add"),
        onclick: onAdd,
      },
      Icon({ name: "plus", size: "sm" }),
    ),
  ]);
};

const detailBody = (
  card: KanbanCard | null | undefined,
  options: {
    onUpdate?: (patch: Partial<KanbanCard>) => void;
    canEdit: boolean;
    controls: DetailControls;
    currentUser?: AvatarProps;
  },
): Element => {
  const { onUpdate, canEdit, controls, currentUser } = options;
  if (!card) return h("div", { class: "sp-kanban-detail" });

  const stats = kanbanChecklistStats(card.checklist);
  const due = parseDueDate(card.dueDate);
  const attachmentCount = kanbanAttachmentsCount(card);
  const commentCount = kanbanCommentsCount(card);
  const assignees = card.assignees ?? [];
  const tags = card.tags ?? [];
  const attachments: FileItem[] = Array.isArray(card.attachments) ? card.attachments : [];
  const comments: KanbanComment[] = Array.isArray(card.comments) ? card.comments : [];

  const meta: Child[] = [];
  if (card.priority) {
    meta.push(
      h(
        "span",
        {
          class: "sp-kanban-card-meta-item sp-kanban-card-priority",
          "data-priority": card.priority,
          title: t("sp.priority"),
        },
        priorityLabel(card.priority),
      ),
    );
  }
  if (due) {
    meta.push(
      h(
        "span",
        {
          class: () =>
            cn(
              "sp-kanban-card-meta-item sp-kanban-card-due",
              due.getTime() < Date.now() && "is-overdue",
            ),
          title: t("sp.dueDate"),
        },
        [Icon({ name: "calendar", size: 14 }), formatDate(due)],
      ),
    );
  }
  if (assignees.length > 0) {
    meta.push(
      h(
        "span",
        {
          class: "sp-kanban-card-meta-item sp-kanban-card-assignees",
          title: t("sp.assignees"),
        },
        AvatarGroup(
          {},
          ...assignees.map((assignee) => Avatar({ ...assignee })),
        ),
      ),
    );
  }
  if (attachmentCount > 0) {
    meta.push(
      h(
        "span",
        { class: "sp-kanban-card-meta-item", title: t("sp.attachments") },
        [Icon({ name: "paperclip", size: 14 }), String(attachmentCount)],
      ),
    );
  }
  if (commentCount > 0) {
    meta.push(
      h("span", { class: "sp-kanban-card-meta-item", title: t("sp.comments") }, [
        COMMENT_SVG(),
        String(commentCount),
      ]),
    );
  }

  const sections: Child[] = [];
  if (card.cover) {
    sections.push(
      h("div", { class: "sp-kanban-detail-cover" }, [
        h("img", { src: card.cover, alt: "", loading: "lazy" }),
      ]),
    );
  }
  if (meta.length > 0) {
    sections.push(h("div", { class: "sp-kanban-detail-meta" }, meta));
  }

  if (canEdit) {
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, t("sp.title")),
        h("input", {
          class: "sp-input sp-kanban-detail-title-input",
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
    const prioritySelect = h(
      "select",
      {
        class: "sp-input sp-kanban-detail-field-input",
        value: () => card.priority ?? "",
        onchange: (event: Event) => {
          const value = (event.target as HTMLSelectElement).value;
          onUpdate?.({ priority: value ? (value as KanbanPriority) : undefined });
        },
      },
      [
        h("option", { value: "" }, "—"),
        ...(["low", "medium", "high", "urgent"] as KanbanPriority[]).map((priority) =>
          h("option", { value: priority }, priorityLabel(priority)()),
        ),
      ],
    );
    const dueInput = h("input", {
      class: "sp-input sp-kanban-detail-field-input",
      type: "date",
      value: () => dateInputValue(card.dueDate),
      onchange: (event: Event) => {
        const value = (event.target as HTMLInputElement).value;
        onUpdate?.({
          dueDate: value ? new Date(`${value}T12:00:00`) : undefined,
        });
      },
    });
    const coverInput = h("input", {
      class: "sp-input sp-kanban-detail-field-input",
      type: "url",
      placeholder: t("sp.cover"),
      value: () => card.cover ?? "",
      onchange: (event: Event) => {
        const value = (event.target as HTMLInputElement).value.trim();
        onUpdate?.({ cover: value || undefined });
      },
    });
    sections.push(
      h("div", { class: "sp-kanban-detail-fields" }, [
        h("label", { class: "sp-kanban-detail-field" }, [
          h("span", { class: "sp-kanban-detail-label" }, t("sp.priority")),
          prioritySelect,
        ]),
        h("label", { class: "sp-kanban-detail-field" }, [
          h("span", { class: "sp-kanban-detail-label" }, t("sp.dueDate")),
          dueInput,
        ]),
        h("label", { class: "sp-kanban-detail-field sp-kanban-detail-field--wide" }, [
          h("span", { class: "sp-kanban-detail-label" }, t("sp.cover")),
          coverInput,
        ]),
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
          { class: "sp-kanban-detail-tags" },
          tags.map((tag, index) =>
            canEdit
              ? h("span", { class: "sp-kanban-detail-tag" }, [
                  renderTag(tag),
                  Button(
                    {
                      variant: "ghost",
                      size: "icon",
                      class: "sp-kanban-detail-remove",
                      "aria-label": t("sp.removeFile", { name: tagLabel(tag) }),
                      title: t("sp.removeFile", { name: tagLabel(tag) }),
                      onclick: () =>
                        onUpdate?.({ tags: tags.filter((_, i) => i !== index) }),
                    },
                    Icon({ name: "x", size: "sm" }),
                  ),
                ])
              : renderTag(tag),
          ),
        ),
      );
    }
    if (canEdit) {
      children.push(
        inlineAdd(t("sp.label"), controls.label, controls.setLabel, addLabel),
      );
    }
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, t("sp.labels")),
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
          { class: "sp-kanban-detail-assignees" },
          assignees.map((assignee, index) => {
            const name = assignee.text ?? assignee.alt ?? "";
            return h("span", { class: "sp-kanban-detail-assignee" }, [
              Avatar({ ...assignee, size: assignee.size ?? "sm" }),
              h("span", { class: "sp-kanban-detail-assignee-name" }, name),
              canEdit
                ? Button(
                    {
                      variant: "ghost",
                      size: "icon",
                      class: "sp-kanban-detail-remove",
                      "aria-label": t("sp.removeFile", { name }),
                      title: t("sp.removeFile", { name }),
                      onclick: () =>
                        onUpdate?.({
                          assignees: assignees.filter((_, i) => i !== index),
                        }),
                    },
                    Icon({ name: "x", size: "sm" }),
                  )
                : null,
            ]);
          }),
        ),
      );
    }
    if (canEdit) {
      children.push(
        inlineAdd(
          t("sp.assignee"),
          controls.assignee,
          controls.setAssignee,
          addAssignee,
        ),
      );
    }
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, t("sp.assignees")),
        ...children,
      ]),
    );
  }

  const hasDescription = card.description != null && card.description !== false;
  if (canEdit) {
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, t("sp.description")),
        h("textarea", {
          class: "sp-input sp-kanban-detail-description-input",
          rows: "4",
          placeholder: t("sp.noDescription"),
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
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, t("sp.description")),
        hasDescription
          ? h(
              "div",
              { class: "sp-kanban-detail-description" },
              typeof card.description === "string"
                ? Markdown({ content: card.description })
                : card.description,
            )
          : h("p", { class: "sp-kanban-detail-empty" }, t("sp.noDescription")),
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
          { class: "sp-kanban-detail-checklist" },
          checklistItems.map((item, index) =>
            h("div", { class: "sp-kanban-detail-check-item" }, [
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
                ? h("input", {
                    class: "sp-input sp-kanban-detail-check-input",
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
                ? h("span", { class: "sp-kanban-detail-check-actions" }, [
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "sp-kanban-detail-remove",
                        disabled: index === 0,
                        "aria-label": t("sp.moveUp"),
                        title: t("sp.moveUp"),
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
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "sp-kanban-detail-remove",
                        disabled: index === checklistItems.length - 1,
                        "aria-label": t("sp.moveDown"),
                        title: t("sp.moveDown"),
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
                    Button(
                      {
                        variant: "ghost",
                        size: "icon",
                        class: "sp-kanban-detail-remove",
                        "aria-label": t("sp.removeFile", { name: textOf(item.label) }),
                        title: t("sp.removeFile", { name: textOf(item.label) }),
                        onclick: () =>
                          updateChecklist(
                            checklistItems.filter((_, i) => i !== index),
                          ),
                      },
                      Icon({ name: "trash-2", size: "sm" }),
                    ),
                  ])
                : null,
            ]),
          ),
        ),
      );
    } else if (stats) {
      children.push(
        h("span", { class: "sp-kanban-detail-count" }, `${stats.done}/${stats.total}`),
      );
    }
    if (canEdit && (checklist === undefined || Array.isArray(checklist))) {
      children.push(
        inlineAdd(
          t("sp.addChecklistItem"),
          controls.checklist,
          controls.setChecklist,
          addChecklistItem,
        ),
      );
    }
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, [
          t("sp.checklist"),
          checklistItems.length > 0
            ? h(
                "span",
                { class: "sp-kanban-detail-count" },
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
          { class: "sp-kanban-detail-attachments" },
          attachments.map((file, index) =>
            h("div", { class: "sp-kanban-detail-attachment" }, [
              Icon({ name: "paperclip", size: 14 }),
              file.href
                ? h(
                    "a",
                    {
                      class: "sp-kanban-detail-attachment-name",
                      href: file.href,
                      target: "_blank",
                      rel: "noopener noreferrer",
                    },
                    file.name,
                  )
                : h("span", { class: "sp-kanban-detail-attachment-name" }, file.name),
              file.size != null
                ? h(
                    "span",
                    { class: "sp-kanban-detail-attachment-size" },
                    formatFileSize(file.size),
                  )
                : null,
              canEdit
                ? Button(
                    {
                      variant: "ghost",
                      size: "icon",
                      class: "sp-kanban-detail-remove",
                      "aria-label": t("sp.removeFile", { name: file.name }),
                      title: t("sp.removeFile", { name: file.name }),
                      onclick: () =>
                        onUpdate?.({
                          attachments: attachments.filter((_, i) => i !== index),
                        }),
                    },
                    Icon({ name: "x", size: "sm" }),
                  )
                : null,
            ]),
          ),
        ),
      );
    } else if (attachmentCount > 0) {
      children.push(
        h("span", { class: "sp-kanban-detail-empty" }, String(attachmentCount)),
      );
    }
    if (canEdit) {
      const fileInput = h("input", {
        type: "file",
        multiple: true,
        class: "sp-kanban-detail-file-input",
        onchange: (event: Event) => {
          const input = event.target as HTMLInputElement;
          const files = Array.from(input.files ?? []);
          if (files.length > 0) {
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
          }
          input.value = "";
        },
      }) as HTMLInputElement;
      children.push(
        h("div", { class: "sp-kanban-detail-inline-add" }, [
          fileInput,
          Button(
            {
              variant: "outline",
              size: "sm",
              onclick: () => fileInput.click(),
            },
            [Icon({ name: "paperclip", size: "sm" }), t("sp.addAttachment")],
          ),
        ]),
      );
    }
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, [
          t("sp.attachments"),
          attachmentCount > 0
            ? h("span", { class: "sp-kanban-detail-count" }, String(attachmentCount))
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
        { author: currentUser, text, time: new Date() },
      ],
    });
    controls.setComment("");
  };
  if (canEdit || comments.length > 0 || commentCount > 0) {
    const children: Child[] = [];
    if (comments.length > 0) {
      children.push(
        h(
          "div",
          { class: "sp-kanban-detail-comments" },
          comments.map((comment) => {
            const author = comment.author;
            const authorData =
              author != null && author !== false && !isChildArg(author)
                ? (author as AvatarProps)
                : null;
            const authorName = authorData
              ? (authorData.text ?? authorData.alt ?? "")
              : "";
            const time =
              comment.time instanceof Date
                ? formatDate(comment.time, undefined, true)
                : comment.time;
            return h("div", { class: "sp-kanban-detail-comment" }, [
              authorData
                ? Avatar({ ...authorData, size: authorData.size ?? "sm" })
                : author != null && author !== false
                  ? h(
                      "span",
                      { class: "sp-kanban-detail-comment-author" },
                      author as Child,
                    )
                  : null,
              h("div", { class: "sp-kanban-detail-comment-body" }, [
                h("div", { class: "sp-kanban-detail-comment-head" }, [
                  authorName
                    ? h(
                        "span",
                        { class: "sp-kanban-detail-comment-name" },
                        authorName,
                      )
                    : null,
                  time != null && time !== false
                    ? h("span", { class: "sp-kanban-detail-comment-time" }, time)
                    : null,
                ]),
                h("div", { class: "sp-kanban-detail-comment-text" }, comment.text),
              ]),
            ]);
          }),
        ),
      );
    } else if (commentCount > 0) {
      children.push(
        h(
          "span",
          { class: "sp-kanban-detail-empty" },
          `${commentCount} ${t("sp.comments")()}`,
        ),
      );
    }
    if (canEdit) {
      children.push(
        h("div", { class: "sp-kanban-detail-comment-form" }, [
          h("textarea", {
            class: "sp-input sp-kanban-detail-comment-input",
            rows: "2",
            placeholder: t("sp.addComment"),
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
            t("sp.addComment"),
          ),
        ]),
      );
    }
    sections.push(
      h("div", { class: "sp-kanban-detail-section" }, [
        h("h3", { class: "sp-kanban-detail-label" }, [
          t("sp.comments"),
          commentCount > 0
            ? h("span", { class: "sp-kanban-detail-count" }, String(commentCount))
            : null,
        ]),
        ...children,
      ]),
    );
  }

  return h("div", { class: "sp-kanban-detail" }, sections);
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
    onDelete,
    confirmDelete = true,
    currentUser,
    footer,
    class: cls,
    ...rest
  } = props;
  const state = useStateValue<boolean>(open, false, onOpenChange);
  const getCard = (): KanbanCard | null | undefined => readProp(card);
  const canEdit = (editable !== false) && typeof onUpdate === "function";
  const pendingDelete = signal(false);

  const commentDraft = useStateValue<string>(undefined, "");
  const assigneeDraft = useStateValue<string>(undefined, "");
  const labelDraft = useStateValue<string>(undefined, "");
  const checklistDraft = useStateValue<string>(undefined, "");
  const controls: DetailControls = {
    comment: commentDraft.read,
    setComment: commentDraft.write,
    assignee: assigneeDraft.read,
    setAssignee: assigneeDraft.write,
    label: labelDraft.read,
    setLabel: labelDraft.write,
    checklist: checklistDraft.read,
    setChecklist: checklistDraft.write,
  };

  const hasFooter = typeof onDelete === "function" || footer != null;
  const footerNode = hasFooter
    ? () => [
        ...(onDelete
          ? [
              ...(pendingDelete()
                ? [
                    Button(
                      {
                        variant: "outline",
                        size: "sm",
                        onclick: () => pendingDelete(false),
                      },
                      t("sp.cancel"),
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
                pendingDelete() ? t("sp.confirmDelete") : t("sp.delete"),
              ),
            ]
          : []),
        footer ?? null,
      ]
    : undefined;

  return Dialog(
    {
      ...rest,
      open: state.read,
      onOpenChange: (value: boolean) => {
        if (!value) pendingDelete(false);
        state.write(value);
      },
      class: mergeClass("sp-kanban-detail-dialog", cls),
      title: () => {
        const current = getCard();
        return current?.title != null && current.title !== false
          ? current.title
          : t("sp.cardDetails")();
      },
      footer: footerNode,
    },
    () =>
      detailBody(getCard(), {
        onUpdate,
        canEdit,
        controls,
        currentUser,
      }),
  );
}
