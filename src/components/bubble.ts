import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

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
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface BubbleSlotProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

/** Bubble — the visible surface of a chat message. */
export function Bubble(
  props: BubbleProps = {},
  ...children: Child[]
): Element {
  const { variant = "default", align, class: cls, ...rest } = props;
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
    children,
  );
}

/** BubbleContent — inner content of a bubble. */
export function BubbleContent(
  props: BubbleSlotProps = {},
  ...children: Child[]
): Element {
  const { class: cls, ...rest } = props;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-bubble-content", cls) },
    children,
  );
}

/** BubbleGroup — stacks consecutive bubbles from the same sender. */
export function BubbleGroup(
  props: BubbleSlotProps = {},
  ...children: Child[]
): Element {
  const { class: cls, ...rest } = props;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-bubble-group", cls) },
    children,
  );
}

export interface BubbleReactionsProps extends BubbleSlotProps {
  side?: PropValue<"top" | "bottom">;
  align?: PropValue<"start" | "end">;
}

/** BubbleReactions — reaction chips shown under a bubble. */
export function BubbleReactions(
  props: BubbleReactionsProps = {},
  ...children: Child[]
): Element {
  const { side = "bottom", align = "end", class: cls, ...rest } = props;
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
    children,
  );
}
