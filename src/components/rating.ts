import { h, signal } from "sigpro";
import { t } from "../lang/index.ts";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";

export interface RatingProps {
  value?: PropValue<number>;
  onValueChange?: (value: number) => void;
  max?: number;
  /** Allow clearing by clicking the current value. Default true. */
  clearable?: boolean;
  disabled?: PropValue<boolean>;
  size?: PropValue<"sm" | "default" | "lg">;
  /** Custom icon (defaults to star). */
  icon?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const STAR = () =>
  h("svg", { viewBox: "0 0 24 24", width: "1em", height: "1em", "aria-hidden": "true" },
    h("path", {
      d: "M11.48 3.5a.56.56 0 0 1 1.04 0l2.12 4.3c.16.32.47.55.83.6l4.75.69c.52.08.73.71.35 1.08l-3.44 3.35c-.26.25-.38.62-.32.98l.81 4.73c.09.52-.46.91-.92.67l-4.25-2.23a1 1 0 0 0-.93 0l-4.25 2.23c-.46.24-1.01-.15-.92-.67l.81-4.73a1.1 1.1 0 0 0-.32-.98L3.4 10.17a.62.62 0 0 1 .35-1.08l4.75-.69c.36-.05.67-.28.83-.6l2.15-4.3Z",
      class: "sp-rating-star-shape",
      "stroke-width": "1.4",
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
    }),
  );

/** Rating — star rating input. */
export function Rating(props: RatingProps): Element {
  const { value, onValueChange, max = 5, clearable = true, disabled, size = "default", icon, class: cls, ...rest } = props;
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

  const internal = (): string => {
    const sz = typeof size === "function" ? (size as () => string)() : size;
    return cn("sp-rating", sz && sz !== "default" && `sp-rating--${sz}`);
  };

  return h("div", {
    ...rest,
    class: mergeClass(internal, cls),
    role: "radiogroup",
    "aria-label": t("sp.rating"),
    onmouseleave: () => hover(null),
  }, Array.from({ length: max }, (_, i) => {
    const n = i + 1;
    return h("button", {
      type: "button",
      class: () => "sp-rating-star" + (n <= active() ? " is-active" : ""),
      "aria-label": () => t(n > 1 ? "sp.stars" : "sp.star", { count: n })(),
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
    }, icon ?? STAR());
  }));

  function clamp(n: number, min: number, max: number) { return Math.max(min, Math.min(max, n)); }
}
