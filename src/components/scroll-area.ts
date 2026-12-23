import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { propGetter } from "../core/props.ts";
import { isChildArg, flattenChildren } from "../core/args.ts";

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export interface ScrollAreaProps {
  /** Axes that scroll. Default "vertical". */
  orientation?: PropValue<ScrollAreaOrientation>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * ScrollArea — scrollable viewport with a thin, theme-aware scrollbar.
 *
 *   ScrollArea({ class: "h-48" }, content)
 *   ScrollArea({ orientation: "horizontal" }, row)
 */
export function ScrollArea(props: ScrollAreaProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as ScrollAreaProps; }
  const { orientation = "vertical", class: cls, ...rest } = props as ScrollAreaProps;
  const axis = propGetter(orientation, "vertical");
  return h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-scroll-area", cls),
      "data-orientation": axis,
    },
    flattenChildren(children),
  );
}
