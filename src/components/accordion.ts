import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";

const accordionStyles = cva("sp-accordion", {
  variants: {
    size: {
      sm: "sp-accordion--sm",
      lg: "sp-accordion--lg",
    },
  },
});

export type AccordionSize = "sm" | "default" | "lg";

export interface AccordionItem {
  value: string;
  title: Child;
  content: Child;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  type?: "single" | "multiple";
  collapsible?: boolean;
  size?: PropValue<AccordionSize>;
  value?: PropValue<string | null> | PropValue<string[]>;
  onValueChange?: (value: string | string[] | null) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CHEVRON = (): Element =>
  h(
    "svg",
    {
      class: "sp-accordion-chevron",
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
  );

/** Accordion — single or multiple expandable sections. */
export function Accordion(props: AccordionProps): Element {
  const {
    items,
    type = "single",
    collapsible = true,
    size,
    value,
    onValueChange,
    class: cls,
    ...rest
  } = props;

  let isOpen: (v: string) => boolean;
  let toggle: (v: string) => void;

  if (type === "multiple") {
    const state = useStateValue<string[]>(
      value as PropValue<string[]>,
      [],
      (v) => onValueChange?.(v),
    );
    isOpen = (v) => state.read().includes(v);
    toggle = (v) => {
      const cur = state.read();
      state.write(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
    };
  } else {
    const state = useStateValue<string | null>(
      value as PropValue<string | null>,
      null,
      (v) => onValueChange?.(v),
    );
    isOpen = (v) => state.read() === v;
    toggle = (v) => {
      if (state.read() === v) {
        if (collapsible) state.write(null);
      } else {
        state.write(v);
      }
    };
  }

  return h(
    "div",
    { ...rest, class: mergeClass(accordionStyles({ size }), cls) },
    items.map((item, i) => {
      const id = `sp-accordion-${i}`;
      return h("div", { class: "sp-accordion-item", "data-state": () => (isOpen(item.value) ? "open" : "closed") }, [
        h(
          "button",
          {
            type: "button",
            class: "sp-accordion-trigger",
            id: `${id}-trigger`,
            disabled: item.disabled,
            "aria-expanded": () => (isOpen(item.value) ? "true" : "false"),
            "aria-controls": `${id}-panel`,
            onclick: () => {
              if (!item.disabled) toggle(item.value);
            },
          },
          [h("span", {}, item.title), CHEVRON()],
        ),
        h(
          "div",
          {
            class: "sp-accordion-panel",
            id: `${id}-panel`,
            role: "region",
            "aria-labelledby": `${id}-trigger`,
            "data-state": () => (isOpen(item.value) ? "open" : "closed"),
            inert: () => !isOpen(item.value),
          },
          h(
            "div",
            { class: "sp-accordion-body" },
            h("div", { class: "sp-accordion-inner" }, item.content),
          ),
        ),
      ]);
    }),
  );
}
