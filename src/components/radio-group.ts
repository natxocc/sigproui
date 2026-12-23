import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { uid } from "../primitives/dom.ts";
import { useStateValue } from "../core/state.ts";

export interface RadioItem {
  value: string;
  label?: Child;
  disabled?: boolean;
  id?: string;
}

export type RadioSize = "sm" | "default" | "lg";

export interface RadioGroupProps {
  items: RadioItem[];
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: PropValue<boolean>;
  orientation?: "vertical" | "horizontal";
  size?: PropValue<RadioSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * RadioGroup — data-driven radio group using native inputs (free keyboard
 * support: arrows move within the group).
 *
 *   RadioGroup({ items: [{ value: "a", label: "Option A" }], value: pick })
 */
export function RadioGroup(props: RadioGroupProps): Element {
  const {
    items,
    value,
    onValueChange,
    name,
    disabled,
    orientation = "vertical",
    size,
    class: cls,
    ...rest
  } = props;
  const state = useStateValue<string | null>(
    value,
    null,
    onValueChange ? (v) => v != null && onValueChange(v) : undefined,
  );
  const groupName = name ?? uid("ig-radio");

  const isDisabled = (item: RadioItem): boolean =>
    item.disabled === true ||
    (readProp(disabled) === true);

  return h(
    "div",
    {
      role: "radiogroup",
      ...rest,
      class: mergeClass(
        cn(
          "ig-radio-group",
          orientation === "horizontal" && "ig-radio-group--horizontal",
        ),
        cls,
      ),
      "aria-orientation": orientation,
    },
    items.map((item) =>
      h(
        "label",
        {
          class: cn(
            "ig-radio-item",
            isDisabled(item) && "ig-radio-item--disabled",
          ),
        },
        [
          h("input", {
            type: "radio",
            class: () => {
              const s = readProp(size);
              return cn("ig-radio-input", s === "sm" && "ig-radio-input--sm", s === "lg" && "ig-radio-input--lg");
            },
            name: groupName,
            value: item.value,
            id: item.id,
            disabled: isDisabled(item),
            checked: () => state.read() === item.value,
            onchange: () => state.write(item.value),
          }),
          h("span", { class: "ig-radio-label" }, item.label ?? item.value),
        ],
      ),
    ),
  );
}
