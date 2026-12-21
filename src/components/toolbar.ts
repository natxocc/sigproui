import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";

export interface ToolbarProps {
  /** Render as a nested cluster that wraps as a unit and inherits the toolbar gap. */
  group?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Horizontal layout toolbar with wrapping and gap. Add `group: true` for a
 * nested cluster of controls; use `Marker({ variant: "separator",
 * orientation: "vertical", decorative: true })` between clusters. Pass
 * `role="toolbar"` / `aria-label` yourself; rest attributes go to the container.
 */
export function Toolbar(
  props: ToolbarProps = {},
  ...kids: (Child | Child[])[]
): Element {
  const { group = false, class: cls, ...rest } = props;
  return h(
    "div",
    {
      ...rest,
      class: mergeClass(group ? "sp-toolbar-group" : "sp-toolbar", cls),
    },
    flattenChildren(kids),
  ) as Element;
}
