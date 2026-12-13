import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";

const badgeStyles = cva("sp-badge", {
  variants: {
    variant: {
      default: "sp-badge--default",
      secondary: "sp-badge--secondary",
      destructive: "sp-badge--destructive",
      outline: "sp-badge--outline",
    },
  },
  defaultVariants: { variant: "default" },
});

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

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
