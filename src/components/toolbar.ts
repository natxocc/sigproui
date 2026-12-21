import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface ToolbarProps {
  /** Render as a nested cluster that wraps as a unit and inherits the toolbar gap. */
  group?: boolean;
  class?: PropValue<string>;
  children?: Child | Child[];
  [key: string]: unknown;
}

const flattenChildren = (input: unknown[]): Child[] => {
  const out: Child[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    out.push(value as Child);
  };
  for (const value of input) walk(value);
  return out;
};

const resolveChildren = (positional: unknown[], fromProps: unknown): Child[] => {
  const list =
    positional.length > 0
      ? positional
      : fromProps == null
        ? []
        : [fromProps];
  return flattenChildren(list);
};

/**
 * Horizontal layout toolbar with wrapping and gap. Add `group: true` for a
 * nested cluster of controls; use `Marker({ variant: "separator",
 * orientation: "vertical", decorative: true })` between clusters. Pass
 * `role="toolbar"` / `aria-label` yourself; rest attributes go to the container.
 */
export function Toolbar(
  props: ToolbarProps = {},
  ...children: (Child | Child[])[]
): Element {
  const { group = false, class: cls, children: propChildren, ...rest } = props;
  return h(
    "div",
    {
      ...rest,
      class: mergeClass(group ? "sp-toolbar-group" : "sp-toolbar", cls),
    },
    resolveChildren(children, propChildren),
  ) as Element;
}
