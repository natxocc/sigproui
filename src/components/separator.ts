import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { propGetter } from "../core/props.ts";
import { isChildArg, flattenChildren } from "../core/args.ts";

export type SeparatorOrientation = "horizontal" | "vertical";

export interface SeparatorProps {
  /** Divider direction. Default "horizontal". */
  orientation?: PropValue<SeparatorOrientation>;
  /** Decorative divider, ignored by assistive tech. */
  decorative?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Separator — horizontal or vertical divider with an optional centered label.
 *
 *   Separator()
 *   Separator({ orientation: "vertical" })
 *   Separator("Today")
 */
export function Separator(props: SeparatorProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as SeparatorProps; }
  const {
    orientation = "horizontal",
    decorative = false,
    class: cls,
    ...rest
  } = props as SeparatorProps;
  const dir = propGetter(orientation, "horizontal");
  const body = flattenChildren(children);
  const labeled = body.length > 0;

  const userRole = rest.role;
  const userAriaOrientation = rest["aria-orientation"];

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        () => cn("ig-separator", labeled && "ig-separator--labeled"),
        cls,
      ),
      "data-orientation": dir,
      role: () => (decorative ? userRole : "separator"),
      "aria-orientation": () => {
        if (decorative) return userAriaOrientation;
        return dir();
      },
    },
    labeled ? [h("span", { class: "ig-separator-label" }, body)] : null,
  );
}
