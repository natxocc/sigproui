import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";

export type SwitchSize = "sm" | "default" | "lg";

export interface SwitchProps {
  checked?: PropValue<boolean>;
  onCheckedChange?: (checked: boolean) => void;
  size?: PropValue<SwitchSize>;
  class?: PropValue<string>;
  disabled?: PropValue<boolean>;
  [key: string]: unknown;
}

/** Switch — self-styling toggle with role="switch". */
export function Switch(props: SwitchProps = {}): Element {
  const {
    checked,
    onCheckedChange,
    size,
    class: cls,
    disabled,
    ...rest
  } = props;
  const userClick = (props as any).onclick as ((e: MouseEvent) => void) | undefined;
  const state = useStateValue(checked, false, onCheckedChange);

  return h(
    "button",
    {
      type: "button",
      role: "switch",
      ...rest,
      class: mergeClass(
        () => {
          const s = typeof size === "function" ? (size as () => SwitchSize)() : size;
          return cn("sp-switch", s === "sm" && "sp-switch--sm", s === "lg" && "sp-switch--lg");
        },
        cls,
      ),
      disabled,
      "aria-checked": () => (state.read() ? "true" : "false"),
      onclick: (e: MouseEvent) => {
        userClick?.(e);
        if (
          disabled === true ||
          (typeof disabled === "function" && disabled())
        ) {
          return;
        }
        state.write(!state.read());
      },
    },
    h("span", { class: "sp-switch-thumb", "aria-hidden": "true" }),
  );
}
