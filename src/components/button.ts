import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { isChildArg } from "../core/args.ts";

export const buttonStyles = cva("ig-btn", {
  variants: {
    variant: {
      default: "ig-btn--default",
      secondary: "ig-btn--secondary",
      info: "ig-btn--info",
      success: "ig-btn--success",
      warning: "ig-btn--warning",
      error: "ig-btn--error",
      outline: "ig-btn--outline",
      ghost: "ig-btn--ghost",
      link: "ig-btn--link",
    },
    size: {
      sm: "ig-btn--sm",
      lg: "ig-btn--lg",
      icon: "ig-btn--icon",
    },
  },
  defaultVariants: { variant: "default" },
});

export type ButtonVariant =
  | "default"
  | "secondary"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "outline"
  | "ghost"
  | "link";
/** `default` is the base size. `icon` is a square icon-only button. */
export type ButtonSize = "sm" | "default" | "lg" | "icon";

export interface ButtonProps {
  variant?: PropValue<ButtonVariant>;
  size?: PropValue<ButtonSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Button — self-styling button. No classes required from the consumer.
 *
 *   Button({ variant: "error", onclick: save }, "Delete")
 */
export function Button(props: ButtonProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as ButtonProps; }
  const { variant = "default", size, class: cls, ...rest } = props as ButtonProps;
  return h(
    "button",
    {
      type: "button",
      ...rest,
      class: mergeClass(buttonStyles({ variant, size }), cls),
    },
    children,
  );
}
