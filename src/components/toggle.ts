import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";

const toggleStyles = cva("sp-toggle", {
  variants: {
    variant: {
      default: "sp-toggle--default",
      outline: "sp-toggle--outline",
    },
    size: {
      sm: "sp-toggle--sm",
      default: "sp-toggle--md",
      lg: "sp-toggle--lg",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export type ToggleVariant = "default" | "outline";
export type ToggleSize = "sm" | "default" | "lg";

export interface ToggleProps {
  pressed?: PropValue<boolean>;
  onPressedChange?: (pressed: boolean) => void;
  variant?: PropValue<ToggleVariant>;
  size?: PropValue<ToggleSize>;
  class?: PropValue<string>;
  disabled?: PropValue<boolean>;
  onclick?: (e: MouseEvent) => void;
  [key: string]: unknown;
}

/** Toggle — two-state button (aria-pressed). */
export function Toggle(props: ToggleProps = {}, ...children: Child[]): Element {
  const {
    pressed,
    onPressedChange,
    variant = "default",
    size = "default",
    class: cls,
    disabled,
    onclick: userClick,
    ...rest
  } = props;
  const state = useStateValue(pressed, false, onPressedChange);

  return h(
    "button",
    {
      type: "button",
      ...rest,
      class: mergeClass(toggleStyles({ variant, size }), cls),
      disabled,
      "aria-pressed": () => (state.read() ? "true" : "false"),
      onclick: (e: MouseEvent) => {
        userClick?.(e);
        if (disabled === true || (typeof disabled === "function" && disabled())) return;
        state.write(!state.read());
      },
    },
    children,
  );
}
