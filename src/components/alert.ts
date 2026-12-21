import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { readProp } from "../core/props.ts";
import { Icon } from "./icon.ts";

export type AlertVariant = "default" | "info" | "success" | "warning" | "error";

/** Visual treatment of the colored variants. Omitted = the default style. */
export type AlertStyle = "soft" | "outline";

export interface AlertProps {
  variant?: PropValue<AlertVariant>;
  style?: PropValue<AlertStyle>;
  title?: Child;
  description?: Child;
  /** Replaces the default icon. Pass `null` to hide it. */
  icon?: Child | null;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ICONS = {
  info: "circle-info",
  warning: "triangle-alert",
  success: "circle-check",
  error: "circle-x",
} as const;

const alertIcon = (variant: PropValue<AlertVariant>): Element =>
  Icon({
    name: ICONS[readProp(variant, "default") as keyof typeof ICONS] ?? ICONS.info,
    size: 20,
    class: "sp-alert-icon",
  });

/** Alert — inline callout for statuses and notices. */
export function Alert(props: AlertProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AlertProps; }
  const {
    variant = "default",
    style,
    title,
    description,
    icon,
    class: cls,
    ...rest
  } = props as AlertProps;

  const iconNode =
    icon === null
      ? null
      : (icon ?? alertIcon(variant));

  return h(
    "div",
    {
      role: "alert",
      ...rest,
      class: mergeClass(
        cn(
          "sp-alert",
          (variant === "info" ||
            variant === "success" ||
            variant === "warning" ||
            variant === "error") &&
            `sp-alert--${variant}`,
          (style === "soft" || style === "outline") && `sp-alert--${style}`,
        ),
        cls,
      ),
    },
    [
      iconNode,
      h("div", { class: "sp-alert-body" }, [
        title ? h("h5", { class: "sp-alert-title" }, title) : null,
        description
          ? h("div", { class: "sp-alert-description" }, description)
          : null,
        children.length > 0
          ? h("div", { class: "sp-alert-description" }, children)
          : null,
      ]),
    ],
  );
}
