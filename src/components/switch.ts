import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { PropValue } from "ignajs";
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
          const s = readProp(size);
          return cn("ig-switch", s === "sm" && "ig-switch--sm", s === "lg" && "ig-switch--lg");
        },
        cls,
      ),
      disabled,
      "aria-checked": () => (state.read() ? "true" : "false"),
      onclick: (e: MouseEvent) => {
        userClick?.(e);
        if (
          Boolean(readProp(disabled))
        ) {
          return;
        }
        state.write(!state.read());
      },
    },
    h("span", { class: "ig-switch-thumb", "aria-hidden": "true" }),
  );
}
