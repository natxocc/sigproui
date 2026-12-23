import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { Icon } from "./icon.ts";

export interface StepsItem {
  label: Child;
  description?: Child;
  icon?: Child;
  color?: string;
  disabled?: boolean;
}

export interface StepsProps {
  items: StepsItem[];
  /** Current step index (0-based). */
  value?: PropValue<number>;
  /** Called with the step index when an enabled step is activated. */
  onValueChange?: (value: number) => void;
  orientation?: "horizontal" | "vertical";
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CHECK = (): Element => Icon({ name: "check", size: 14, strokeWidth: 2.5 });

/** Steps — step progress indicator. Pass `onValueChange` to make steps clickable. */
export function Steps(props: StepsProps): Element {
  const {
    items,
    value = 0,
    onValueChange,
    orientation = "horizontal",
    class: cls,
    ...rest
  } = props;
  const cur = () => {
    const v = readProp(value);
    return Math.max(0, Math.min(items.length - 1, Number(v) || 0));
  };

  return h("ol", {
    ...rest,
    class: mergeClass(cn("ig-steps", orientation === "vertical" && "ig-steps--vertical"), cls),
  }, items.map((step, i) => {
    const status = () => i < cur() ? "complete" : i === cur() ? "current" : "upcoming";
    const colorStyle = () => step.color ? `--ig-step-color:${step.color};` : undefined;
    const interactive = onValueChange != null && !step.disabled;
    const activate = (): void => {
      if (onValueChange != null && !step.disabled) onValueChange(i);
    };
    return h("li", {
      class: () => cn(
        "ig-steps-step",
        `is-${status()}`,
        step.disabled && "is-disabled",
        interactive && "is-clickable",
      ),
      style: colorStyle,
      "aria-current": () => status() === "current" ? "step" : undefined,
      role: interactive ? "button" : undefined,
      tabindex: interactive ? "0" : undefined,
      onclick: interactive ? activate : undefined,
      onkeydown: interactive
        ? (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              activate();
            }
          }
        : undefined,
    }, [
      h("div", { class: "ig-steps-indicator" }, [
        h("span", { class: "ig-steps-circle" }, () => step.icon ?? (status() === "complete" ? CHECK() : String(i + 1))),
        i < items.length - 1 ? h("span", { class: "ig-steps-line", "aria-hidden": "true" }) : null,
      ]),
      h("div", { class: "ig-steps-content" }, [
        h("span", { class: "ig-steps-label" }, step.label),
        step.description ? h("span", { class: "ig-steps-desc" }, step.description) : null,
      ]),
    ]);
  }));
}
