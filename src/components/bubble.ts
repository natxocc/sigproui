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
  /** Reaction chips anchored to the bubble border. */
  reactions?: Child | Child[];
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface BubbleGroupProps {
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
    reactions,
    children: propChildren,
    class: cls,
    ...rest
  } = props as BubbleProps;
  const kind = asValue(variant, "default");
  const side = align === undefined ? undefined : asValue(align, "start");
  const internal = (): string =>
    cn("sp-bubble", kind() !== "default" && `sp-bubble--${kind()}`);
  const body = contentOf(children, propChildren);
  const reactionNode =
    reactions != null
      ? h(
          "div",
          {
            class: "sp-bubble-reactions",
            "data-side": "bottom",
            "data-align": "end",
          },
          reactions,
        )
      : null;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(internal, cls),
      "data-variant": kind,
      "data-align": side,
    },
    reactionNode ? [body, reactionNode] : body,
  );
}

/** BubbleGroup — stacks consecutive bubbles from the same sender. */
export function BubbleGroup(props: BubbleGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as BubbleGroupProps; }
  const { children: propChildren, class: cls, ...rest } = props as BubbleGroupProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-bubble-group", cls) },
    contentOf(children, propChildren),
  );
}
