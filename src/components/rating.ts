import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";

export interface RatingProps {
  value?: PropValue<number>;
  onValueChange?: (value: number) => void;
  max?: number;
  /** Allow clearing by clicking the current value. Default true. */
  clearable?: boolean;
  disabled?: PropValue<boolean>;
  size?: "sm" | "default" | "lg";
  class?: PropValue<string>;
  [key: string]: unknown;
}

const STAR = () =>
  h("svg", { viewBox: "0 0 24 24", width: "1em", height: "1em", "aria-hidden": "true" },
    h("path", {
      d: "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
      class: "sp-rating-star-shape",
      "stroke-width": "1.5",
    }),
  );

/** Rating — star rating input. */
export function Rating(props: RatingProps): Element {
  const { value, onValueChange, max = 5, clearable = true, disabled, size = "default", class: cls, ...rest } = props;
  const state = useStateValue<number>(value, 0, onValueChange);
  const hover = signal<number | null>(null);

  const cur = () => Number(state.read() ?? 0);
  const isDisabled = () => (typeof disabled === "function" ? disabled() : !!disabled);
  const active = () => hover() ?? cur();

  const set = (n: number) => {
    if (isDisabled()) return;
    const next = clearable && n === cur() ? 0 : n;
    state.write(next);
    hover(null);
  };

  return h("div", {
    ...rest,
    class: mergeClass(cn("sp-rating", size !== "default" && `sp-rating--${size}`), cls),
    role: "radiogroup",
    "aria-label": "Rating",
    onmouseleave: () => hover(null),
  }, Array.from({ length: max }, (_, i) => {
    const n = i + 1;
    return h("button", {
      type: "button",
      class: () => "sp-rating-star" + (n <= active() ? " is-active" : ""),
      "aria-label": `${n} star${n > 1 ? "s" : ""}`,
      "aria-checked": () => (cur() === n ? "true" : "false"),
      role: "radio",
      disabled: () => isDisabled() || undefined,
      onmouseenter: () => { if (!isDisabled()) hover(n); },
      onfocus: () => { if (!isDisabled()) hover(n); },
      onblur: () => hover(null),
      onclick: () => set(n),
      onkeydown: (e: KeyboardEvent) => {
        if (isDisabled()) return;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); set(clamp(cur() + 1, 1, max)); }
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); set(clamp(cur() - 1, clearable ? 0 : 1, max)); }
      },
    }, STAR());
  }));

  function clamp(n: number, min: number, max: number) { return Math.max(min, Math.min(max, n)); }
}
