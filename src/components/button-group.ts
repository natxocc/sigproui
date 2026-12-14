import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { Button } from "./button.ts";
import type { ButtonSize, ButtonVariant } from "./button.ts";

export interface ButtonGroupItem {
  value: string;
  label?: Child;
  disabled?: boolean;
}

export interface ButtonGroupProps {
  items: ButtonGroupItem[];
  type?: "single" | "multiple";
  value?: PropValue<string | null> | PropValue<string[]>;
  onValueChange?: (value: string | string[] | null) => void;
  variant?: PropValue<ButtonVariant>;
  size?: PropValue<ButtonSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** ButtonGroup — single or multiple selection over Button components. */
export function ButtonGroup(props: ButtonGroupProps): Element {
  const {
    items,
    type = "single",
    value,
    onValueChange,
    variant = "default",
    size = "default",
    class: cls,
    ...rest
  } = props;

  let selected: () => string[];
  let toggle: (v: string) => void;

  if (type === "multiple") {
    const state = useStateValue<string[]>(
      value as PropValue<string[]>,
      [],
      (v) => onValueChange?.(v),
    );
    selected = () => state.read();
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
    selected = () =>
      state.read() == null ? [] : [state.read() as string];
    toggle = (v) => state.write(state.read() === v ? null : v);
  }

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
          "aria-pressed": () =>
            selected().includes(item.value) ? "true" : undefined,
          onclick: () => {
            if (!item.disabled) toggle(item.value);
          },
        },
        item.label ?? item.value,
      ),
    ),
  );
}
