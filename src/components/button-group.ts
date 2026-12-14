import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { Button } from "./button.ts";
import type { ButtonSize, ButtonVariant } from "./button.ts";

export interface ButtonGroupItem {
  value: string;
  label?: Child;
  disabled?: boolean;
}

export interface ButtonGroupProps {
  items: ButtonGroupItem[];
  variant?: PropValue<ButtonVariant>;
  size?: PropValue<ButtonSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** ButtonGroup — renders a group of buttons together. */
export function ButtonGroup(props: ButtonGroupProps): Element {
  const { items, variant = "default", size = "default", class: cls, ...rest } =
    props;

  const v = typeof variant === "function" ? variant() : variant;
  const s = typeof size === "function" ? size() : size;

  return h(
    "div",
    { role: "group", ...rest, class: mergeClass("sp-button-group", cls) },
    items.map((item) =>
      h(
        Button,
        {
          variant: v,
          size: s,
          type: "button" as const,
          disabled: item.disabled,
        },
        item.label ?? item.value,
      ),
    ),
  );
}
