import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

export interface StepperStep {
  label: Child;
  description?: Child;
  icon?: Child;
  color?: string;
  disabled?: boolean;
}

export interface StepperProps {
  steps: StepperStep[];
  /** Current step index (0-based). */
  value?: PropValue<number>;
  orientation?: "horizontal" | "vertical";
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CHECK = () => h("svg",{viewBox:"0 0 24 24",width:"14",height:"14",fill:"none",stroke:"currentColor","stroke-width":"2.5","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, h("path",{d:"M20 6 9 17l-5-5"}));

/** Stepper — step progress indicator. */
export function Stepper(props: StepperProps): Element {
  const { steps, value = 0, orientation = "horizontal", class: cls, ...rest } = props;
  const cur = () => {
    const v = typeof value === "function" ? (value as () => number)() : value;
    return Math.max(0, Math.min(steps.length - 1, Number(v) || 0));
  };

  return h("ol", {
    ...rest,
    class: mergeClass(cn("sp-stepper", orientation === "vertical" && "sp-stepper--vertical"), cls),
  }, steps.map((step, i) => {
    const status = () => i < cur() ? "complete" : i === cur() ? "current" : "upcoming";
    const colorStyle = () => step.color ? `--sp-step-color:${step.color};` : undefined;
    return h("li", { class: () => cn("sp-stepper-step", `is-${status()}`, step.disabled && "is-disabled"), style: colorStyle, "aria-current": () => status() === "current" ? "step" : undefined }, [
      h("div", { class: "sp-stepper-indicator" }, [
        h("span", { class: "sp-stepper-circle" }, () => step.icon ?? (status() === "complete" ? CHECK() : String(i + 1))),
        i < steps.length - 1 ? h("span", { class: "sp-stepper-line", "aria-hidden": "true" }) : null,
      ]),
      h("div", { class: "sp-stepper-content" }, [
        h("span", { class: "sp-stepper-label" }, step.label),
        step.description ? h("span", { class: "sp-stepper-desc" }, step.description) : null,
      ]),
    ]);
  }));
}
