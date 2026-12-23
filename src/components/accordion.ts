import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { Icon } from "./icon.ts";

const accordionStyles = cva("ig-accordion", {
  variants: {
    size: {
      sm: "ig-accordion--sm",
      lg: "ig-accordion--lg",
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

interface AccordionSharedProps {
  items: AccordionItem[];
  collapsible?: boolean;
  size?: PropValue<AccordionSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface AccordionSingleProps extends AccordionSharedProps {
  multiple?: false;
  value?: PropValue<string | null>;
  onValueChange?: (value: string | null) => void;
}

export interface AccordionMultipleProps extends AccordionSharedProps {
  multiple: true;
  value?: PropValue<string[]>;
  onValueChange?: (value: string[]) => void;
}

export type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

const CHEVRON = (): Element =>
  Icon({ name: "chevron-down", size: 16, class: "ig-accordion-chevron" });

/** Accordion — single or multiple expandable sections. */
export function Accordion(props: AccordionProps): Element {
  const {
    items,
    multiple = false,
    collapsible = true,
    size,
    value,
    onValueChange,
    class: cls,
    ...rest
  } = props;
  const emit = onValueChange as
    | ((value: string | string[] | null) => void)
    | undefined;

  let isOpen: (v: string) => boolean;
  let toggle: (v: string) => void;

  if (multiple) {
    const state = useStateValue<string[]>(
      value as PropValue<string[]>,
      [],
      (v) => emit?.(v),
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
      (v) => emit?.(v),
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
      const id = `ig-accordion-${i}`;
      return h("div", { class: "ig-accordion-item", "data-state": () => (isOpen(item.value) ? "open" : "closed") }, [
        h(
          "button",
          {
            type: "button",
            class: "ig-accordion-trigger",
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
            class: "ig-accordion-panel",
            id: `${id}-panel`,
            role: "region",
            "aria-labelledby": `${id}-trigger`,
            "data-state": () => (isOpen(item.value) ? "open" : "closed"),
            inert: () => !isOpen(item.value),
          },
          h(
            "div",
            { class: "ig-accordion-body" },
            h("div", { class: "ig-accordion-inner" }, item.content),
          ),
        ),
      ]);
    }),
  );
}
