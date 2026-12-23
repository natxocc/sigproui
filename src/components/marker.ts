import { h } from "ignajs";
import { propGetter } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg, flattenChildren } from "../core/args.ts";

export type MarkerVariant = "default" | "border";

export interface MarkerProps {
  variant?: PropValue<MarkerVariant>;
  /** Decorative icon shown before the content. */
  icon?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const markerIcon = (children: Child): Element =>
  h(
    "span",
    { class: "ig-marker-icon", "aria-hidden": "true" },
    children,
  );

const markerContent = (children: Child): Element =>
  h("span", { class: "ig-marker-content" }, children);

/**
 * Marker — inline conversation note or bordered status row.
 *
 *   Marker({ icon: "✓" }, "Explored 4 files")
 *   Marker({ variant: "border" }, "Today")
 */
export function Marker(props: MarkerProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MarkerProps; }
  const {
    variant = "default",
    icon,
    class: cls,
    ...rest
  } = props as MarkerProps;
  const kind = propGetter(variant, "default");
  const internal = (): string =>
    cn("ig-marker", kind() !== "default" && `ig-marker--${kind()}`);
  const body = flattenChildren(children);

  const iconNode =
    icon != null && icon !== false ? markerIcon(icon) : null;
  const contentNode = body.length > 0 ? markerContent(body) : null;

  return h("div", {
    ...rest,
    class: mergeClass(internal, cls),
    "data-variant": kind,
  }, [iconNode, contentNode]);
}
