import { h } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";

export interface SliderProps {
  value?: PropValue<number>;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: PropValue<boolean>;
  orientation?: "horizontal" | "vertical";
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Slider — styled native range input (single value). */
export function Slider(props: SliderProps = {}): Element {
  const {
    value,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    disabled,
    orientation = "horizontal",
    class: cls,
    ...rest
  } = props;
  const state = useStateValue(value, min, onValueChange);

  return h("input", {
    type: "range",
    ...rest,
    class: mergeClass(cn("sp-slider", orientation === "vertical" && "sp-slider--vertical"), cls),
    min,
    max,
    step,
    disabled,
    value: () => String(state.read()),
    oninput: (e: Event) => {
      state.write(Number((e.target as HTMLInputElement).value));
    },
  });
}
