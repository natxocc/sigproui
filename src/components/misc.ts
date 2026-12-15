import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  /** Decorative separators are ignored by assistive tech. */
  decorative?: boolean;
  /** Optional centered label/text. */
  label?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Separator — hairline divider, optionally with centered label. */
export function Separator(props: SeparatorProps = {}): Element {
  const { orientation = "horizontal", decorative = false, label, class: cls, ...rest } =
    props;
  const base = cn(
    "sp-separator",
    orientation === "vertical" && "sp-separator--vertical",
  );
  if (label == null) {
    return h("div", {
      ...rest,
      class: mergeClass(base, cls),
      ...(decorative ? {} : { role: "separator", "aria-orientation": orientation }),
    });
  }
  return h("div", {
    ...rest,
    class: mergeClass(cn(base, "sp-separator--labeled"), cls),
    ...(decorative ? {} : { role: "separator", "aria-orientation": orientation }),
  }, [
    h("span", { class: "sp-separator-line", "aria-hidden": "true" }),
    h("span", { class: "sp-separator-label" }, label),
    h("span", { class: "sp-separator-line", "aria-hidden": "true" }),
  ]);
}

export interface SkeletonProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Skeleton — loading placeholder with a pulse animation. */
export function Skeleton(props: SkeletonProps = {}): Element {
  const { class: cls, ...rest } = props;
  return h("div", { ...rest, class: mergeClass("sp-skeleton", cls) });
}
