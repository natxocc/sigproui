import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

export type FabDirection = "up" | "down";

export interface FabProps {
  /** Arrow direction. Default "up". */
  direction?: PropValue<FabDirection>;
  /** Show/hide with a fade + slide transition. Default true. */
  visible?: PropValue<boolean>;
  /** Accessible name (aria-label). Provide one, or text children, for a11y. */
  label?: PropValue<string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ARROWS: Record<FabDirection, () => Element> = {
  up: () =>
    h(
      "svg",
      { viewBox: "0 0 24 24", width: "20", height: "20", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      [h("path", { d: "M12 19V5" }), h("path", { d: "m5 12 7-7 7 7" })],
    ),
  down: () =>
    h(
      "svg",
      { viewBox: "0 0 24 24", width: "20", height: "20", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      [h("path", { d: "M12 5v14" }), h("path", { d: "m19 12-7 7-7-7" })],
    ),
};

/**
 * Fab — floating action button: a circular icon button with an arrow.
 *
 * The primitive behind ScrollTop and the Chat jump-to-latest button. It owns
 * shape, show/hide transition and the arrow; positioning is up to you (it has
 * no `position` of its own), via the `class` prop or inline styles. Extra
 * content (badges, counters) goes in as children — position them relative to
 * the button by making it positioned first.
 *
 *   Fab({ direction: "down", visible: () => !atBottom(), onclick: jump })
 */
export function Fab(props: FabProps = {}, ...children: Child[]): Element {
  const { direction, visible = true, label, class: cls, ...rest } = props;

  const dir = (): FabDirection =>
    typeof direction === "function" ? (direction as () => FabDirection)() : (direction ?? "up");
  const vis = (): boolean =>
    typeof visible === "function" ? (visible as () => boolean)() : visible !== false;

  return h(
    "button",
    {
      type: "button",
      ...rest,
      class: mergeClass(() => cn("sp-fab", vis() && "is-visible"), cls),
      ...(label != null ? { "aria-label": label } : {}),
    },
    [() => ARROWS[dir()](), ...children],
  );
}