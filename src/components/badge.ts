import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";

const badgeStyles = cva("sp-badge", {
  variants: {
    variant: {
      default: "sp-badge--default",
      secondary: "sp-badge--secondary",
      info: "sp-badge--info",
      success: "sp-badge--success",
      warning: "sp-badge--warning",
      error: "sp-badge--error",
      outline: "sp-badge--outline",
    },
  },
  defaultVariants: { variant: "default" },
});

export type BadgeVariant =
  | "default"
  | "secondary"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "outline";

export interface BadgeProps {
  variant?: PropValue<BadgeVariant>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Badge — small status label. */
export function Badge(props: BadgeProps = {}, ...children: Child[]): Element {
  const { variant = "default", class: cls, ...rest } = props;
  return h(
    "span",
    { ...rest, class: mergeClass(badgeStyles({ variant }), cls) },
    children,
  );
}
