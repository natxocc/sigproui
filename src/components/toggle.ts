import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { isChildArg } from "../core/args.ts";

const toggleStyles = cva("ig-toggle", {
  variants: {
    variant: {
      default: "ig-toggle--default",
      outline: "ig-toggle--outline",
    },
    size: {
      sm: "ig-toggle--sm",
      lg: "ig-toggle--lg",
    },
  },
  defaultVariants: { variant: "default" },
});

export type ToggleVariant = "default" | "outline";
export type ToggleSize = "sm" | "default" | "lg";

export interface ToggleProps {
  checked?: PropValue<boolean>;
  onCheckedChange?: (checked: boolean) => void;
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
    checked,
    onCheckedChange,
    variant = "default",
    size,
    class: cls,
    disabled,
    ...rest
  } = props as ToggleProps;
  const userClick = (props as any).onclick as ((e: MouseEvent) => void) | undefined;
  const state = useStateValue(checked, false, onCheckedChange);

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
