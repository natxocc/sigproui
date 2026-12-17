import { effect, h } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass, cn } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";

export type CheckboxSize = "sm" | "default" | "lg";

export interface CheckboxProps {
  checked?: PropValue<boolean>;
  onCheckedChange?: (checked: boolean) => void;
  indeterminate?: PropValue<boolean>;
  size?: PropValue<CheckboxSize>;
  class?: PropValue<string>;
  disabled?: PropValue<boolean>;
  [key: string]: unknown;
}

/**
 * Checkbox — native checkbox with custom visuals. Supports controlled and
 * uncontrolled usage plus the indeterminate state.
 */
export function Checkbox(props: CheckboxProps = {}): Element {
  const {
    checked,
    onCheckedChange,
    indeterminate,
    size,
    class: cls,
    ...rest
  } = props;
  const state = useStateValue(checked, false, onCheckedChange);

  const node = h("input", {
    type: "checkbox",
    ...rest,
    class: mergeClass(
      () => {
        const s = typeof size === "function" ? (size as () => CheckboxSize)() : size;
        return cn("sp-checkbox", s === "sm" && "sp-checkbox--sm", s === "lg" && "sp-checkbox--lg");
      },
      cls,
    ),
    checked: state.read,
    onchange: (e: Event) => {
      state.write((e.target as HTMLInputElement).checked);
    },
  }) as HTMLInputElement;

  if (indeterminate !== undefined) {
    if (typeof indeterminate === "function") {
      const stop = effect(() => {
        node.indeterminate = indeterminate();
      });
      ((node as unknown as { _cln?: (() => void)[] })._cln ??= []).push(stop);
    } else {
      node.indeterminate = indeterminate;
    }
  }

  return node;
}
