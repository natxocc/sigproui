import { h } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { isChildArg } from "../core/args.ts";

const toggleStyles = cva("sp-toggle", {
  variants: {
    variant: {
      default: "sp-toggle--default",
      outline: "sp-toggle--outline",
    },
    size: {
      sm: "sp-toggle--sm",
      lg: "sp-toggle--lg",
    },
  },
  defaultVariants: { variant: "default" },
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
  [key: string]: unknown;
}

/** Toggle — two-state button (aria-pressed). */
export function Toggle(props: ToggleProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as ToggleProps; }
  const {
    pressed,
    onPressedChange,
    variant = "default",
    size,
    class: cls,
    disabled,
    ...rest
  } = props as ToggleProps;
  const userClick = (props as any).onclick as ((e: MouseEvent) => void) | undefined;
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
        if (Boolean(readProp(disabled))) return;
        state.write(!state.read());
      },
    },
    children,
  );
}
