import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { DEFAULT_COLOR, normalizeHex } from "../core/color.ts";
import { useStateValue } from "../core/state.ts";
import { createPopup, type PopupApi } from "./_popup.ts";
import { Color, type ColorProps } from "./color.ts";

export type ColorPickerSize = "sm" | "default" | "lg";

export interface ColorPickerProps extends Omit<ColorProps, "class"> {
  size?: PropValue<ColorPickerSize>;
  mode?: "full" | "palette";
  class?: PropValue<string>;
}

/** ColorPicker — trigger + popover with Color panel. */
export function ColorPicker(props: ColorPickerProps): Element {
  const { value, onValueChange, presets, size, mode, class: cls, ...rest } = props;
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

  const popup = createPopup({
    trigger: (api) =>
      h(
        "button",
        {
          type: "button",
          class: mergeClass(
            () => {
              const s = typeof size === "function" ? (size as () => unknown)() : size;
              return cn("sp-color-picker-trigger", s === "sm" && "sp-color-picker--sm", s === "lg" && "sp-color-picker--lg");
            },
            cls as any,
          ),
          "aria-haspopup": "dialog",
          "aria-expanded": () => (api.open() ? "true" : "false"),
          title: raw,
          "aria-label": raw,
          ...rest,
        },
        h("span", { class: "sp-color-picker-dot", style: () => `background:${raw()};` }),
      ) as HTMLButtonElement,
    content: panel,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    toggleOnClick: true,
  });

  return popup.root;
}
