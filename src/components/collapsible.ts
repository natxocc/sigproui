import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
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
  const id = uid("ig-collapsible");

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-collapsible", cls),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    [
      h("div", { class: "ig-collapsible-trigger-slot" }, [
        h(
          "button",
          {
            type: "button",
            class: "ig-collapsible-trigger",
            id: `${id}-trigger`,
            "aria-expanded": () => (state.read() ? "true" : "false"),
            "aria-controls": `${id}-content`,
            onclick: () => state.write(!state.read()),
          },
          [
            h("span", {}, trigger),
            Icon({ name: "chevron-down", size: 16, class: "ig-collapsible-chevron" }),
          ],
        ),
      ]),
      h(
        "div",
        {
          class: "ig-collapsible-content",
          id: `${id}-content`,
          role: "region",
          "aria-labelledby": `${id}-trigger`,
          inert: () => !state.read(),
        },
        h("div", { class: "ig-collapsible-inner" }, flattenChildren(kids)),
      ),
    ],
  );
}
