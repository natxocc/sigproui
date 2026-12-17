import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type MarkerVariant = "default" | "border" | "separator";
export type MarkerOrientation = "horizontal" | "vertical";

export interface MarkerProps {
  variant?: PropValue<MarkerVariant>;
  /** Decorative icon shown before the content. */
  icon?: Child;
  /** Orientation for `variant: "separator"`. Default "horizontal". */
  orientation?: MarkerOrientation;
  /** Separator is decorative and ignored by assistive tech. */
  decorative?: boolean;
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

const markerIcon = (children: Child): Element =>
  h(
    "span",
    { class: "sp-marker-icon", "aria-hidden": "true" },
    children,
  );

const markerContent = (children: Child): Element =>
  h("span", { class: "sp-marker-content" }, children);

/**
 * Marker — inline conversation note, status row or horizontal/vertical separator.
 *
 *   Marker({ icon: "✓" }, "Explored 4 files")
 *   Marker({ variant: "separator" }, "Today")
 */
export function Marker(props: MarkerProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MarkerProps; }
  const {
    variant = "default",
    icon,
    orientation = "horizontal",
    decorative = false,
    children: propChildren,
    class: cls,
    ...rest
  } = props as MarkerProps;
  const kind = asValue(variant, "default");
  const internal = (): string =>
    cn("sp-marker", kind() !== "default" && `sp-marker--${kind()}`);
  const body: Child[] =
    children.length > 0
      ? children
      : Array.isArray(propChildren)
        ? propChildren
        : propChildren == null
          ? []
          : [propChildren];

  const isSeparator = (): boolean => kind() === "separator";
  const role = rest.role;
  const ariaOrientation = rest["aria-orientation"];

  const attrs = {
    ...rest,
    class: mergeClass(internal, cls),
    "data-variant": kind,
    "data-orientation": orientation,
    role: () => (isSeparator() && !decorative ? "separator" : role),
    "aria-orientation": () => {
      if (!isSeparator()) return ariaOrientation;
      return decorative ? undefined : orientation;
    },
  };

  const iconNode =
    icon != null && icon !== false ? markerIcon(icon) : null;
  const contentNode = body.length > 0 ? markerContent(body) : null;

  return h("div", attrs, [iconNode, contentNode]);
}
