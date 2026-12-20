import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { DEFAULT_COLOR, normalizeHex } from "../core/color.ts";
import { useStateValue } from "../core/state.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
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
  const open = signal(false);
  const guard = createDismissGuard();

  const raw = () => state.read() || DEFAULT_COLOR;
  const hex = () => normalizeHex(raw());
  const display = () => hex() ?? raw();

  const panel = h(
    "div",
    { class: "sp-color-picker-panel", role: "dialog", tabindex: "-1" },
    Color({
      value: () => hex() ?? DEFAULT_COLOR,
      onValueChange: (v: string) => state.write(v),
      presets: presets as string[] | undefined,
      mode,
      size,
    }),
  ) as HTMLElement;

  const trigger = h(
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
      "aria-expanded": () => (open() ? "true" : "false"),
      onclick: () => { if (guard.recent()) return; open(!open()); },
      ...rest,
    },
    [
      h("span", { class: "sp-color-picker-dot", style: () => `background:${raw()};` }),
      h("span", { class: "sp-color-picker-value" }, () => display()),
    ],
  ) as HTMLButtonElement;

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    onOutside: () => { guard.mark(); open(false); },
    content: panel,
    anchor: trigger,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    guard,
  });

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(disposeFloating);
  return root;
}
