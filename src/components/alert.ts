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
      fill: "currentColor",
      "fill-rule": "evenodd",
      "aria-hidden": "true",
    },
    [
      h("path", {
        d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 9h2v5h-2Zm0-4h2v2h-2Z",
      }),
    ],
  );

const WARNING_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "currentColor",
      "fill-rule": "evenodd",
      "aria-hidden": "true",
    },
    [
      h("path", {
        d: "M12 3.5 21.5 20h-19Zm-1 6.5h2v5h-2Zm0 6h2v2h-2Z",
      }),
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
      fill: "currentColor",
      "fill-rule": "evenodd",
      "aria-hidden": "true",
    },
    [
      h("path", {
        d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3.8 10.2 2.4 2.4 6.2-6.2-1.4-1.4-4.8 4.8-1-1Z",
      }),
    ],
  );

const ERROR_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-alert-icon",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "currentColor",
      "fill-rule": "evenodd",
      "aria-hidden": "true",
    },
    [
      h("path", {
        d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3.2 5.5L12 10.7l3.2-3.2 1.3 1.3L13.3 12l3.2 3.2-1.3 1.3L12 13.3l-3.2 3.2-1.3-1.3L10.7 12 7.5 8.8Z",
      }),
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
