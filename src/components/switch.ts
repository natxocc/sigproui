import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";

export interface SwitchProps {
  checked?: PropValue<boolean>;
  onCheckedChange?: (checked: boolean) => void;
  class?: PropValue<string>;
  disabled?: PropValue<boolean>;
  [key: string]: unknown;
}

/** Switch — self-styling toggle with role="switch". */
export function Switch(props: SwitchProps = {}): Element {
  const {
    checked,
    onCheckedChange,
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
      class: mergeClass("sp-switch", cls),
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
