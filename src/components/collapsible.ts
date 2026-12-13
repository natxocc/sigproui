import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";

export interface CollapsibleProps {
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  trigger?: Child;
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Collapsible — disclosure region built from a trigger and a panel. */
export function Collapsible(props: CollapsibleProps): Element {
  const { open, onOpenChange, trigger, children, class: cls, ...rest } = props;
  const state = useStateValue<boolean>(open, false, onOpenChange);
  const id = uid("sp-collapsible");

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-collapsible", cls),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    [
      h("div", { class: "sp-collapsible-trigger-slot" }, [
        h(
          "button",
          {
            type: "button",
            class: "sp-collapsible-trigger",
            id: `${id}-trigger`,
            "aria-expanded": () => (state.read() ? "true" : "false"),
            "aria-controls": `${id}-content`,
            onclick: () => state.write(!state.read()),
          },
          [
            h("span", {}, trigger),
            h(
              "svg",
              {
                class: "sp-collapsible-chevron",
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
              h("path", { d: "m6 9 6 6 6-6" }),
            ),
          ],
        ),
      ]),
      h(
        "div",
        {
          class: "sp-collapsible-content",
          id: `${id}-content`,
          role: "region",
          "aria-labelledby": `${id}-trigger`,
          inert: () => !state.read(),
        },
        h("div", { class: "sp-collapsible-inner" }, children),
      ),
    ],
  );
}
