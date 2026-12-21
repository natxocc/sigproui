import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { isChildArg } from "../core/args.ts";

export const buttonStyles = cva("sp-btn", {
  variants: {
    variant: {
      default: "sp-btn--default",
      secondary: "sp-btn--secondary",
      info: "sp-btn--info",
      success: "sp-btn--success",
      warning: "sp-btn--warning",
      error: "sp-btn--error",
      outline: "sp-btn--outline",
      ghost: "sp-btn--ghost",
      link: "sp-btn--link",
    },
    size: {
      sm: "sp-btn--sm",
      lg: "sp-btn--lg",
      icon: "sp-btn--icon",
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
