import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";

const buttonStyles = cva("sp-btn", {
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
      xs: "sp-btn--xs",
      sm: "sp-btn--sm",
      default: "sp-btn--md",
      lg: "sp-btn--lg",
      icon: "sp-btn--icon",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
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
export type ButtonSize = "xs" | "sm" | "default" | "lg" | "icon";

export interface ButtonProps {
  variant?: PropValue<ButtonVariant>;
  size?: PropValue<ButtonSize>;
  class?: PropValue<string>;
  disabled?: PropValue<boolean>;
  type?: "button" | "submit" | "reset";
  [key: string]: unknown;
}

/**
 * Button — self-styling button. No classes required from the consumer.
 *
 *   Button({ variant: "error", onclick: save }, "Delete")
 */
export function Button(props: ButtonProps = {}, ...children: Child[]): Element {
  const { variant = "default", size = "default", class: cls, ...rest } = props;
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
