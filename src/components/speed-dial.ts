import { h, signal } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";
import { Icon } from "./icon.ts";

export interface SpeedDialAction {
  icon: Child;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}

export interface SpeedDialProps {
  actions: SpeedDialAction[];
  /** Main trigger icon. */
  icon?: Child;
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  direction?: "up" | "down" | "left" | "right";
  class?: PropValue<string>;
  [key: string]: unknown;
}

const PLUS = (): Element => Icon({ name: "plus", size: 20 });

/** h() moves DOM nodes into place, so user-supplied icon nodes shared between
 *  instances (e.g. one actions array reused by two dials) would be stolen by
 *  the second consumer. Clone them per button. */
const asChild = (c: Child): Child =>
  c instanceof Node ? (c.cloneNode(true) as Node) : c;

/** SpeedDial — floating action button that reveals quick actions. */
export function SpeedDial(props: SpeedDialProps): Element {
  const { actions, icon, open, onOpenChange, direction = "up", class: cls, ...rest } = props;
  const state = useStateValue<boolean>(open, false, onOpenChange);
  const toggle = () => state.write(!state.read());

  return h("div", { ...rest, class: mergeClass(cn("ig-speed-dial", `ig-speed-dial--${direction}`), cls), "data-open": () => state.read() ? "true" : "false" }, [
    h("div", { class: "ig-speed-dial-actions", "aria-hidden": () => state.read() ? "false" : "true" },
      actions.map((a) => h("button", {
        type: "button",
        class: "ig-speed-dial-action",
        title: a.label,
        "aria-label": a.label,
        disabled: a.disabled || undefined,
        onclick: () => { a.onClick?.(); state.write(false); },
        tabindex: () => state.read() ? "0" : "-1",
      }, [
        h("span", { class: "ig-speed-dial-action-icon" }, asChild(a.icon)),
        h("span", { class: "ig-speed-dial-action-label" }, a.label),
      ])),
    ),
    h("button", {
      type: "button",
      class: "ig-speed-dial-trigger",
      "aria-expanded": () => state.read() ? "true" : "false",
      "aria-label": t("ig.speedDial"),
      onclick: toggle,
    }, h("span", { class: () => cn("ig-speed-dial-trigger-icon", state.read() && "is-open") }, asChild(icon) ?? PLUS())),
  ]);
}
