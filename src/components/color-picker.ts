import { h } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { DEFAULT_COLOR, normalizeHex } from "../core/color.ts";
import { readProp } from "../core/props.ts";
import { useStateValue } from "../core/state.ts";
import { createPopup, type PopupApi } from "./_popup.ts";
import type { PickerTrigger } from "./_picker.ts";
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

  const panel = (api: PopupApi): HTMLElement =>
    h(
      "div",
      { class: "sp-color-picker-panel", role: "dialog", tabindex: "-1" },
      Color({
        value: () => hex() ?? DEFAULT_COLOR,
        onValueChange: (v: string) => {
          state.write(v);
          // Palette mode is a dropdown of final choices: close after picking.
          if (mode === "palette") api.setOpen(false);
        },
        presets: presets as string[] | undefined,
        mode,
        size,
      }),
    ) as HTMLElement;

  const currentColor = (): string => hex() ?? raw();
  const popup = createPopup({
    trigger: (api) => {
      if (typeof trigger === "function") {
        return trigger({
          open: api.open,
          label: currentColor,
          isPlaceholder: () => false,
          value: currentColor,
        });
      }
      if (trigger) return trigger;
      return h(
        "button",
        {
          type: "button",
          class: mergeClass(
            () => {
              const s = readProp(size);
              return cn("sp-color-picker-trigger", s === "sm" && "sp-color-picker--sm", s === "lg" && "sp-color-picker--lg");
            },
            cls as any,
          ),
          title: raw,
          "aria-label": raw,
          ...rest,
        },
        h("span", { class: "sp-color-picker-dot", style: () => `background:${raw()};` }),
      ) as HTMLButtonElement;
    },
    content: panel,
    open,
    onOpenChange,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    toggleOnClick: true,
    ariaHaspopup: "dialog",
  });

  return popup.root;
}
