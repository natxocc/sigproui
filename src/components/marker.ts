import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type MarkerVariant = "default" | "border" | "separator";

export interface MarkerProps {
  variant?: PropValue<MarkerVariant>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface MarkerSlotProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

/**
 * Marker — inline conversation note, status row or labeled separator.
 * Use role="status" for streaming updates and MarkerIcon for decorative icons.
 */
export function Marker(props: MarkerProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MarkerProps; }
  const { variant = "default", class: cls, ...rest } = props as MarkerProps;
  const kind = asValue(variant, "default");
  const internal = (): string =>
    cn("sp-marker", kind() !== "default" && `sp-marker--${kind()}`);

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(internal, cls),
      "data-variant": kind,
    },
    children,
  );
}

/** MarkerIcon — decorative icon slot; hidden from assistive tech. */
export function MarkerIcon(props: MarkerSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MarkerSlotProps; }
  const { class: cls, ...rest } = props as MarkerSlotProps;
  return h(
    "span",
    {
      ...rest,
      class: mergeClass("sp-marker-icon", cls),
      "aria-hidden": "true",
    },
    children,
  );
}

/** MarkerContent — the marker text. */
export function MarkerContent(props: MarkerSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MarkerSlotProps; }
  const { class: cls, ...rest } = props as MarkerSlotProps;
  return h(
    "span",
    { ...rest, class: mergeClass("sp-marker-content", cls) },
    children,
  );
}
