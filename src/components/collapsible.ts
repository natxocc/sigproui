import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";
import { Icon } from "./icon.ts";
import { uid } from "../primitives/dom.ts";

export interface CollapsibleProps {
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  trigger?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Collapsible — disclosure region built from a trigger and a panel. */
export function Collapsible(props: CollapsibleProps, ...kids: Child[]): Element {
  const { open, onOpenChange, trigger, class: cls, ...rest } = props;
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
            Icon({ name: "chevron-down", size: 16, class: "sp-collapsible-chevron" }),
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
        h("div", { class: "sp-collapsible-inner" }, flattenChildren(kids)),
      ),
    ],
  );
}
