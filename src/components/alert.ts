import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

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
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [h("circle", { cx: "12", cy: "12", r: "10" }), h("path", { d: "M12 16v-4" }), h("path", { d: "M12 8h.01" })],
  );

const ALERT_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }),
      h("path", { d: "M12 9v4" }),
      h("path", { d: "M12 17h.01" }),
    ],
  );

const CHECK_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "10" }),
      h("path", { d: "m9 12 2 2 4-4" }),
    ],
  );

/** Alert — inline callout for statuses and notices. */
export function Alert(props: AlertProps = {}, ...children: Child[]): Element {
  const {
    variant = "default",
    style,
    title,
    description,
    icon,
    class: cls,
    ...rest
  } = props;

  const iconNode =
    icon === null
      ? null
      : (icon ??
        (variant === "success"
          ? CHECK_SVG()
          : variant === "error" || variant === "warning"
            ? ALERT_SVG()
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
