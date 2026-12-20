import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";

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

const PLUS = () => h("svg", {viewBox:"0 0 24 24",width:"20",height:"20",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, [
  h("path",{d:"M5 12h14"}), h("path",{d:"M12 5v14"}),
]);

/** SpeedDial — floating action button that reveals quick actions. */
export function SpeedDial(props: SpeedDialProps): Element {
  const { actions, icon, open, onOpenChange, direction = "up", class: cls, ...rest } = props;
  const state = useStateValue<boolean>(open, false, onOpenChange);
  const toggle = () => state.write(!state.read());

  return h("div", { ...rest, class: mergeClass(cn("sp-speed-dial", `sp-speed-dial--${direction}`), cls), "data-open": () => state.read() ? "true" : "false" }, [
    h("div", { class: "sp-speed-dial-actions", "aria-hidden": () => state.read() ? "false" : "true" },
      actions.map((a) => h("button", {
        type: "button",
        class: "sp-speed-dial-action",
        title: a.label,
        "aria-label": a.label,
        disabled: a.disabled || undefined,
        onclick: () => { a.onClick?.(); state.write(false); },
        tabindex: () => state.read() ? "0" : "-1",
      }, [
        h("span", { class: "sp-speed-dial-action-icon" }, a.icon),
        h("span", { class: "sp-speed-dial-action-label" }, a.label),
      ])),
    ),
    h("button", {
      type: "button",
      class: "sp-speed-dial-trigger",
      "aria-expanded": () => state.read() ? "true" : "false",
      "aria-label": t("sp.speedDial"),
      onclick: toggle,
    }, h("span", { class: () => cn("sp-speed-dial-trigger-icon", state.read() && "is-open") }, icon ?? PLUS())),
  ]);
}
