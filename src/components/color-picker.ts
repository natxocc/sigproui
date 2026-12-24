import { h } from "ignajs";
import type { PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { DEFAULT_COLOR, normalizeHex } from "../core/color.ts";
import { readProp } from "../core/props.ts";
import { useStateValue } from "../core/state.ts";
import { pickerShell, type PickerTrigger } from "./_picker.ts";
import { Color, type ColorProps } from "./color.ts";

export type ColorPickerSize = "sm" | "default" | "lg";

export interface ColorPickerProps extends Omit<ColorProps, "class"> {
  size?: PropValue<ColorPickerSize>;
  mode?: "full" | "palette";
  class?: PropValue<string>;
  /** Custom trigger element, or builder receiving the open state and current color. */
  trigger?: PickerTrigger<string>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
}

/** ColorPicker — trigger + popover with Color panel. */
export function ColorPicker(props: ColorPickerProps): Element {
  const {
    value,
    onValueChange,
    presets,
    size,
    mode,
    class: cls,
    trigger,
    open,
    onOpenChange,
    ...rest
  } = props;
  const state = useStateValue<string>(value as PropValue<string> | undefined, DEFAULT_COLOR, onValueChange as ((v: string) => void) | undefined);

  const raw = () => state.read() || DEFAULT_COLOR;
  const hex = () => normalizeHex(raw());
  const currentColor = (): string => hex() ?? raw();

  return pickerShell<string>({
    trigger,
    open,
    onOpenChange,
    label: currentColor,
    isPlaceholder: () => false,
    value: currentColor,
    renderDefaultTrigger: () =>
      h(
        "button",
        {
          type: "button",
          class: mergeClass(
            () => {
              const s = readProp(size);
              return cn("ig-color-picker-trigger", s === "sm" && "ig-color-picker--sm", s === "lg" && "ig-color-picker--lg");
            },
            cls as any,
          ),
          title: raw,
          "aria-label": raw,
          ...rest,
        },
        h("span", { class: "ig-color-picker-dot", style: () => `background:${raw()};` }),
      ) as HTMLButtonElement,
    panel: (close) =>
      h(
        "div",
        { class: "ig-color-picker-panel", role: "dialog", tabindex: "-1" },
        Color({
          value: () => hex() ?? DEFAULT_COLOR,
          onValueChange: (v: string) => {
            state.write(v);
            // Palette mode is a dropdown of final choices: close after picking.
            if (mode === "palette") close();
          },
          presets: presets as string[] | undefined,
          mode,
          size,
        }),
      ) as HTMLElement,
  });
}
