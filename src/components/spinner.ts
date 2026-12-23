import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";

export type SpinnerSize = "sm" | "default" | "lg";
export type SpinnerVariant = "default" | "typing";

export interface SpinnerProps {
  size?: PropValue<SpinnerSize>;
  /** Visual variant: "default" draws the spinning arc, "typing" the three
   * bouncing dots (chat "someone is typing…"). */
  variant?: PropValue<SpinnerVariant>;
  /** Accessible name announced to assistive tech. Defaults to the translated "loading" string. */
  label?: PropValue<string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Spinner — loading indicator. Keep the accessible label meaningful when the
 * spinner is the only feedback on screen. The `typing` variant renders three
 * bouncing dots; compose your own visible text next to it if you want one.
 */
export function Spinner(props: SpinnerProps = {}): Element {
  const { size, variant, label = t("ig.loading"), class: cls, ...rest } = props;

  const kind = (): SpinnerVariant =>
    readProp(variant, "default");

  const internal = (): string => {
    const value = readProp(size);
    return cn(
      "ig-spinner",
      kind() === "typing" && "ig-spinner--typing",
      value && value !== "default" && `ig-spinner--${value}`,
    );
  };

  const arc = h(
    "svg",
    {
      class: "ig-spinner-icon",
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      h("circle", {
        cx: "12",
        cy: "12",
        r: "9",
        stroke: "currentColor",
        "stroke-width": "2.5",
        opacity: "0.2",
      }),
      h("path", {
        d: "M21 12a9 9 0 0 0-9-9",
        stroke: "currentColor",
        "stroke-width": "2.5",
        "stroke-linecap": "round",
      }),
    ],
  );

  const dots = h(
    "span",
    { class: "ig-typing-dots", "aria-hidden": "true" },
    [
      h("span", { class: "ig-typing-dot" }),
      h("span", { class: "ig-typing-dot" }),
      h("span", { class: "ig-typing-dot" }),
    ],
  );

  return h(
    "span",
    {
      ...rest,
      class: mergeClass(internal, cls),
      role: "status",
      "aria-label": label,
    },
    () => (kind() === "typing" ? dots : arc),
  );
}
