import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { uid } from "../primitives/dom.ts";
import { useStateValue } from "../core/state.ts";

export interface RadioItem {
  value: string;
  label?: Child;
  disabled?: boolean;
  id?: string;
}

export interface RadioGroupProps {
  items: RadioItem[];
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: PropValue<boolean>;
  orientation?: "vertical" | "horizontal";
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
    class: cls,
    ...rest
  } = props;
  const state = useStateValue<string | null>(
    value,
    null,
    onValueChange ? (v) => v != null && onValueChange(v) : undefined,
  );
  const groupName = name ?? uid("sp-radio");

  const isDisabled = (item: RadioItem): boolean =>
    item.disabled === true ||
    (typeof disabled === "function" ? disabled() : disabled === true);

  return h(
    "div",
    {
      role: "radiogroup",
      ...rest,
      class: mergeClass(
        cn(
          "sp-radio-group",
          orientation === "horizontal" && "sp-radio-group--horizontal",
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
            "sp-radio-item",
            isDisabled(item) && "sp-radio-item--disabled",
          ),
        },
        [
          h("input", {
            type: "radio",
            class: "sp-radio-input",
            name: groupName,
            value: item.value,
            id: item.id,
            disabled: isDisabled(item),
            checked: () => state.read() === item.value,
            onchange: () => state.write(item.value),
          }),
          h("span", { class: "sp-radio-label" }, item.label ?? item.value),
        ],
      ),
    ),
  );
}
