import { h } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import type { PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";

export interface ProgressProps {
  /** Value between 0 and `max`. null/undefined → indeterminate state. */
  value?: PropValue<number | null | undefined>;
  max?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Progress — determinate or indeterminate progress bar. */
export function Progress(props: ProgressProps = {}): Element {
  const { value, max = 100, class: cls, ...rest } = props;

  const current = (): number | null => {
    const v = readProp(value);
    if (v == null) return null;
    return Math.max(0, Math.min(max, Number(v)));
  };

  return h(
    "div",
    {
      role: "progressbar",
      ...rest,
      class: mergeClass("sp-progress", cls),
      "aria-valuemin": 0,
      "aria-valuemax": max,
      "aria-valuenow": () => current(),
      "data-state": () => (current() == null ? "indeterminate" : "determinate"),
    },
    h("div", {
      class: "sp-progress-indicator",
      style: (): Record<string, string> => {
        const v = current();
        return v == null ? {} : { width: `${(v / max) * 100}%` };
      },
    }),
  );
}
