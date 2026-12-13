import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  /** Decorative separators are ignored by assistive tech. */
  decorative?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Separator — hairline divider. */
export function Separator(props: SeparatorProps = {}): Element {
  const { orientation = "horizontal", decorative = false, class: cls, ...rest } =
    props;
  return h("div", {
    ...rest,
    class: mergeClass(
      cn(
        "sp-separator",
        orientation === "vertical" && "sp-separator--vertical",
      ),
      cls,
    ),
    ...(decorative
      ? {}
      : { role: "separator", "aria-orientation": orientation }),
  });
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
