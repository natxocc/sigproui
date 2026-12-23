import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { isChildArg } from "../core/args.ts";

const tagStyles = cva("ig-tag", {
  variants: {
    variant: {
      default: "ig-tag--default",
      secondary: "ig-tag--secondary",
      info: "ig-tag--info",
      success: "ig-tag--success",
      warning: "ig-tag--warning",
      error: "ig-tag--error",
      outline: "ig-tag--outline",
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
    { ...rest, style: mergedStyle, class: mergeClass(color ? "ig-tag ig-tag--custom" : tagStyles({ variant }), cls) },
    children,
  );
}
