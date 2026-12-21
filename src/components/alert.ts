import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { readProp } from "../core/props.ts";
import { formatDate, formatWith } from "../lang/format.ts";
import { Icon } from "./icon.ts";

export type AlertVariant = "default" | "info" | "success" | "warning" | "error";

/** Visual treatment of the colored variants. Omitted = the default style. */
export type AlertStyle = "soft" | "outline";

export interface AlertProps {
  variant?: PropValue<AlertVariant>;
  style?: PropValue<AlertStyle>;
  title?: Child;
  description?: Child;
  /** Metadata pinned to the right of the title line. `Date` values are formatted with the active locale. */
  time?: PropValue<Child | Date>;
  /** Left accent border. `true` uses the variant color; a string is any CSS color. */
  accent?: PropValue<boolean | string>;
  /** Replaces the default icon. Any element works (e.g. an `Avatar`); pass `null` to hide it. */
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

const isVariant = (value: AlertVariant): value is Exclude<AlertVariant, "default"> =>
  value === "info" || value === "success" || value === "warning" || value === "error";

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
    time,
    accent,
    icon,
    class: cls,
    ...rest
  } = props as AlertProps;

  const iconNode =
    icon === null
      ? null
      : (icon ?? alertIcon(variant));

  const internalClass = (): string => {
    const v = readProp(variant);
    const s = readProp(style);
    return cn(
      "sp-alert",
      isVariant(v) && `sp-alert--${v}`,
      (s === "soft" || s === "outline") && `sp-alert--${s}`,
      readProp(accent) && "sp-alert--accent",
    );
  };

  const accentStyle = (): string | undefined => {
    const a = readProp(accent);
    return typeof a === "string" && a ? `border-left-color:${a}` : undefined;
  };

  const timeContent = (): Child => {
    const value = readProp(time);
    if (value == null || typeof value === "boolean") return null;
    if (value instanceof Date) return formatDate(value, undefined, true);
    return value;
  };

  const timeTooltip = (): string | undefined => {
    const value = readProp(time);
    return value instanceof Date
      ? formatWith(value, { dateStyle: "full", timeStyle: "long" })
      : undefined;
  };

  const headerNode = (): Child => {
    const hasTitle = title != null && title !== false;
    const hasTime = time != null && time !== false;
    if (!hasTitle && !hasTime) return null;
    return h("div", { class: "sp-alert-header" }, [
      hasTitle ? h("h5", { class: "sp-alert-title" }, title) : null,
      hasTime
        ? h("span", { class: "sp-alert-time", title: timeTooltip }, () => timeContent())
        : null,
    ]);
  };

  return h(
    "div",
    {
      role: "alert",
      ...rest,
      class: mergeClass(internalClass, cls),
      style: accentStyle,
    },
    [
      iconNode,
      h("div", { class: "sp-alert-body" }, [
        () => headerNode(),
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
