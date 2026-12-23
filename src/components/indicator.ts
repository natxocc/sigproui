import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg, flattenChildren } from "../core/args.ts";

export type IndicatorVariant =
  | "default"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "neutral"
  | "online"
  | "away"
  | "offline";

export type IndicatorSize = "sm" | "default" | "lg";

export interface IndicatorProps {
  variant?: PropValue<IndicatorVariant>;
  size?: PropValue<IndicatorSize>;
  /** Pulsing animation (useful for live/sync states). */
  pulse?: PropValue<boolean>;
  /** Visible label next to the dot. Omit for a dot-only indicator. */
  label?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Indicator — small status dot, optionally with a label.
 *
 * Use it for presence, unread/live state, sync status, or any semantic state.
 * For a counter attached to another element use `Badge`.
 *
 *   Indicator({ variant: "success", label: "Online" })
 *   Indicator({ variant: "error", pulse: true, "aria-label": "Disconnected" })
 */
export function Indicator(props: IndicatorProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) {
    children.unshift(props as Child);
    props = {} as IndicatorProps;
  }
  const { variant = "default", size, pulse, label, class: cls, ...rest } = props as IndicatorProps;
  const body = flattenChildren(children);
  const text = label ?? (body.length > 0 ? body : null);
  const hasLabel = text != null && text !== false && !(Array.isArray(text) && text.length === 0);

  const dot = h("span", {
    class: () => {
      const v = readProp(variant, "default");
      const s = readProp(size);
      const p = readProp(pulse);
      return cn(
        "ig-indicator-dot",
        v && v !== "default" && `ig-indicator-dot--${v}`,
        s && s !== "default" && `ig-indicator-dot--${s}`,
        p && "ig-indicator-dot--pulse",
      );
    },
    "aria-hidden": "true",
  });

  // Dot-only: the root is the dot itself (caller provides aria-label when needed).
  if (!hasLabel) {
    return h("span", {
      ...rest,
      class: mergeClass(() => {
        const v = readProp(variant, "default");
        const s = readProp(size);
        const p = readProp(pulse);
        return cn(
          "ig-indicator-dot",
          v && v !== "default" && `ig-indicator-dot--${v}`,
          s && s !== "default" && `ig-indicator-dot--${s}`,
          p && "ig-indicator-dot--pulse",
        );
      }, cls),
      "aria-hidden": rest["aria-label"] ? undefined : "true",
    });
  }

  return h(
    "span",
    {
      ...rest,
      class: mergeClass(() => {
        const s = readProp(size);
        return cn("ig-indicator", s && s !== "default" && `ig-indicator--${s}`);
      }, cls),
    },
    [dot, h("span", { class: "ig-indicator-label" }, text)],
  );
}
