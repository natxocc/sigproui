import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type BubbleAlign = "start" | "end";
export type BubbleVariant =
  | "default"
  | "secondary"
  | "muted"
  | "tinted"
  | "outline"
  | "ghost"
  | "info"
  | "success"
  | "warning"
  | "error";

export interface BubbleProps {
  variant?: PropValue<BubbleVariant>;
  align?: PropValue<BubbleAlign>;
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface BubbleSlotProps {
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

/** Positional children win; `children` passed via props is the fallback. */
const contentOf = (
  positional: Child[],
  fromProps: Child | Child[] | undefined,
): Child | Child[] | undefined =>
  positional.length > 0 ? positional : fromProps;

/** Bubble — the visible surface of a chat message. */
export function Bubble(props: BubbleProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as BubbleProps; }
  const {
    variant = "default",
    align,
    children: propChildren,
    class: cls,
    ...rest
  } = props as BubbleProps;
  const kind = asValue(variant, "default");
  const side = align === undefined ? undefined : asValue(align, "start");
  const internal = (): string =>
    cn("sp-bubble", kind() !== "default" && `sp-bubble--${kind()}`);

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(internal, cls),
      "data-variant": kind,
      "data-align": side,
    },
    contentOf(children, propChildren),
  );
}

/** BubbleContent — inner content of a bubble. */
export function BubbleContent(props: BubbleSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as BubbleSlotProps; }
  const { children: propChildren, class: cls, ...rest } = props as BubbleSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-bubble-content", cls) },
    contentOf(children, propChildren),
  );
}

/** BubbleGroup — stacks consecutive bubbles from the same sender. */
export function BubbleGroup(props: BubbleSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as BubbleSlotProps; }
  const { children: propChildren, class: cls, ...rest } = props as BubbleSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-bubble-group", cls) },
    contentOf(children, propChildren),
  );
}

export interface BubbleReactionsProps extends BubbleSlotProps {
  side?: PropValue<"top" | "bottom">;
  align?: PropValue<"start" | "end">;
}

/** BubbleReactions — reaction chips shown under a bubble. */
export function BubbleReactions(props: BubbleReactionsProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as BubbleReactionsProps; }
  const {
    side = "bottom",
    align = "end",
    children: propChildren,
    class: cls,
    ...rest
  } = props as BubbleReactionsProps;
  const sideValue = (): string =>
    typeof side === "function" ? side() : side;
  const alignValue = (): string =>
    typeof align === "function" ? align() : align;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-bubble-reactions", cls),
      "data-side": sideValue,
      "data-align": alignValue,
    },
    contentOf(children, propChildren),
  );
}
