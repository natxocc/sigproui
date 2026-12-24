import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type BadgeVariant = "default" | "secondary" | "info" | "success" | "warning" | "error";
export type BadgePosition = "top-right" | "top-left" | "bottom-right" | "bottom-left";
export type BadgeSize = "sm" | "default" | "lg";

export interface BadgeProps {
  /** Value shown in the badge (number, text, or custom content). */
  value?: PropValue<Child>;
  dot?: boolean;
  max?: number;
  showZero?: boolean;
  variant?: PropValue<BadgeVariant>;
  position?: BadgePosition;
  /** Visual size. Default "default" (1.1rem). */
  size?: PropValue<BadgeSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Badge — indicator attached to another element (count/dot). */
export function Badge(props: BadgeProps | Child = {}, child?: Child): Element  {
  if (isChildArg(props)) { child = props as Child; props = {} as BadgeProps; }
  const {
    value,
    dot = false,
    max = 99,
    showZero = false,
    variant = "error",
    position = "top-right",
    size = "default",
    class: cls,
    ...rest
  } = props as BadgeProps;

  const text = () => {
    if (dot) return "";
    const v = readProp(value);
    if (v == null || v === false) return "";
    if (typeof v === "number") {
      if (v === 0 && !showZero) return "";
      return v > max ? `${max}+` : String(v);
    }
    return String(v);
  };

  const visible = () => dot || text() !== "";

  return h("span", { ...rest, class: mergeClass("ig-badge-wrap", cls) }, [
    child ?? null,
    () => visible()
      ? h("span", {
          class: () => {
            const v = readProp(variant);
            const s = readProp(size);
            return cn(
              "ig-badge",
              `ig-badge--${v}`,
              `ig-badge--${position}`,
              `ig-badge--size-${s}`,
              dot && "ig-badge--dot",
            );
          },
        }, dot ? null : text())
      : null,
  ]);
}
