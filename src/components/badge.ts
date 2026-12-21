import { h } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type BadgeVariant = "default" | "secondary" | "info" | "success" | "warning" | "error";
export type BadgePosition = "top-right" | "top-left" | "bottom-right" | "bottom-left";

export interface BadgeProps {
  /** Value shown in the badge (number, text, or custom content). */
  value?: PropValue<Child>;
  dot?: boolean;
  max?: number;
  showZero?: boolean;
  variant?: PropValue<BadgeVariant>;
  position?: BadgePosition;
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

  return h("span", { ...rest, class: mergeClass("sp-badge-wrap", cls) }, [
    child ?? null,
    () => visible()
      ? h("span", {
          class: () => {
            const v = readProp(variant);
            return cn("sp-badge", `sp-badge--${v}`, `sp-badge--${position}`, dot && "sp-badge--dot");
          },
        }, dot ? null : text())
      : null,
  ]);
}
