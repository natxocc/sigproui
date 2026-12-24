import { h } from "ignajs";
import type { Child } from "ignajs";
import type { ListTagInput } from "../components/list.ts";
import { Tooltip } from "../components/tooltip.ts";
import { t } from "../lang/index.ts";
import type { KanbanPriority } from "./kanban-model.ts";

/** Best-effort text extraction from a Child (used for search/filter/screen readers). */
export const childText = (value: Child | undefined): string => {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map((v) => childText(v as Child)).join(" ");
  if (typeof value === "function") {
    try {
      return childText(value() as Child);
    } catch {
      return "";
    }
  }
  if (typeof Node !== "undefined" && value instanceof Node) {
    return (value.textContent ?? "").trim();
  }
  return "";
};

export const tagLabel = (tag: ListTagInput): string =>
  typeof tag === "string" ? tag : childText(tag.label);

export const priorityLabel = (priority: KanbanPriority): (() => string) => {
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

export const commentIcon = (size: number): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: String(size),
      height: String(size),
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

export const tip = (
  trigger: Element,
  label: Child,
  side: "top" | "bottom" | "left" | "right" = "top",
): Element => Tooltip({ trigger, side }, label);
