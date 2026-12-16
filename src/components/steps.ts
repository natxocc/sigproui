import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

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
  orientation?: "horizontal" | "vertical";
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CHECK = () => h("svg",{viewBox:"0 0 24 24",width:"14",height:"14",fill:"none",stroke:"currentColor","stroke-width":"2.5","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, h("path",{d:"M20 6 9 17l-5-5"}));

/** Steps — step progress indicator. */
export function Steps(props: StepsProps): Element {
  const { items, value = 0, orientation = "horizontal", class: cls, ...rest } = props;
  const cur = () => {
    const v = typeof value === "function" ? (value as () => number)() : value;
    return Math.max(0, Math.min(items.length - 1, Number(v) || 0));
  };

  return h("ol", {
    ...rest,
    class: mergeClass(cn("sp-steps", orientation === "vertical" && "sp-steps--vertical"), cls),
  }, items.map((step, i) => {
    const status = () => i < cur() ? "complete" : i === cur() ? "current" : "upcoming";
    const colorStyle = () => step.color ? `--sp-step-color:${step.color};` : undefined;
    return h("li", { class: () => cn("sp-steps-step", `is-${status()}`, step.disabled && "is-disabled"), style: colorStyle, "aria-current": () => status() === "current" ? "step" : undefined }, [
      h("div", { class: "sp-steps-indicator" }, [
        h("span", { class: "sp-steps-circle" }, () => step.icon ?? (status() === "complete" ? CHECK() : String(i + 1))),
        i < items.length - 1 ? h("span", { class: "sp-steps-line", "aria-hidden": "true" }) : null,
      ]),
      h("div", { class: "sp-steps-content" }, [
        h("span", { class: "sp-steps-label" }, step.label),
        step.description ? h("span", { class: "sp-steps-desc" }, step.description) : null,
      ]),
    ]);
  }));
}
