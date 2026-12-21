import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { isChildArg } from "../core/args.ts";

const tagStyles = cva("sp-tag", {
  variants: {
    variant: {
      default: "sp-tag--default",
      secondary: "sp-tag--secondary",
      info: "sp-tag--info",
      success: "sp-tag--success",
      warning: "sp-tag--warning",
      error: "sp-tag--error",
      outline: "sp-tag--outline",
    },
  },
  defaultVariants: { variant: "default" },
});

export type TagVariant =
  | "default"
  | "secondary"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "outline";

export interface TagProps {
  variant?: PropValue<TagVariant>;
  /** Custom CSS color (overrides variant colors). */
  color?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Tag — small status label. */
export function Tag(props: TagProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TagProps; }
  const { variant = "default", color, class: cls, style, ...rest } = props as TagProps & { style?: any };
  const colorStyle = color
    ? `background: color-mix(in oklch, ${color} 18%, transparent); color: ${color}; border: 1px solid color-mix(in oklch, ${color} 35%, transparent);`
    : undefined;
  const mergedStyle = [colorStyle, typeof style === "string" ? style : undefined].filter(Boolean).join(" ") || undefined;
  return h(
    "span",
    { ...rest, style: mergedStyle, class: mergeClass(color ? "sp-tag sp-tag--custom" : tagStyles({ variant }), cls) },
    children,
  );
}
