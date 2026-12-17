import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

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

const INFO_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "M12 11v5" }),
      h("path", { d: "M12 7.5h.01", "stroke-width": "2.6" }),
    ],
  );

const WARNING_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("path", { d: "M12 4.5 20.5 19h-17Z" }),
      h("path", { d: "M12 10v4" }),
      h("path", { d: "M12 16.8h.01", "stroke-width": "2.6" }),
    ],
  );

const CHECK_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "m8.5 12.3 2.3 2.3 4.7-5.1" }),
    ],
  );

const ERROR_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "m9.2 9.2 5.6 5.6" }),
      h("path", { d: "m14.8 9.2-5.6 5.6" }),
    ],
  );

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
      : (icon ??
        (variant === "success"
          ? CHECK_SVG()
          : variant === "warning"
            ? WARNING_SVG()
            : variant === "error"
              ? ERROR_SVG()
              : INFO_SVG()));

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
