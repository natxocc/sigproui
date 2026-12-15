import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";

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
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Tag — small status label. */
export function Tag(props: TagProps = {}, ...children: Child[]): Element {
  const { variant = "default", class: cls, ...rest } = props;
  return h(
    "span",
    { ...rest, class: mergeClass(tagStyles({ variant }), cls) },
    children,
  );
}
