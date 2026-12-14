import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import type { ToggleSize, ToggleVariant } from "./toggle.ts";

export interface ToggleGroupItem {
  value: string;
  label?: Child;
  disabled?: boolean;
}

export interface ToggleGroupProps {
  items: ToggleGroupItem[];
  type?: "single" | "multiple";
  value?: PropValue<string | null> | PropValue<string[]>;
  onValueChange?: (value: string | string[] | null) => void;
  variant?: PropValue<ToggleVariant>;
  size?: PropValue<ToggleSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** ToggleGroup — single or multiple selection over Toggle buttons. */
export function ToggleGroup(props: ToggleGroupProps): Element {
  const {
    items,
    type = "single",
    value,
    onValueChange,
    variant = "default",
    size,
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
  const itemClass = [
    "sp-toggle",
    v === "outline" ? "sp-toggle--outline" : "sp-toggle--default",
    s === "sm" ? "sp-toggle--sm" : s === "lg" ? "sp-toggle--lg" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return h(
    "div",
    { role: "group", ...rest, class: mergeClass("sp-toggle-group", cls) },
    items.map((item) =>
      h(
        "button",
        {
          type: "button",
          class: itemClass,
          disabled: item.disabled,
          "aria-pressed": () => (selected().includes(item.value) ? "true" : "false"),
          onclick: () => {
            if (!item.disabled) toggle(item.value);
          },
        },
        item.label ?? item.value,
      ),
    ),
  );
}
