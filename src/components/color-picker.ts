import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
import { Color, type ColorProps } from "./color.ts";

export type ColorPickerSize = "sm" | "default" | "lg";

export interface ColorPickerProps extends Omit<ColorProps, "class"> {
  placeholder?: string;
  size?: PropValue<ColorPickerSize>;
  class?: PropValue<string>;
}

const normalizeHex = (v: string): string | null => {
  let s = v.trim();
  if (!s) return null;
  if (s[0] !== "#") s = "#" + s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) { const r=s[1]!,g=s[2]!,b=s[3]!; return ("#"+r+r+g+g+b+b).toUpperCase(); }
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  return null;
};

/** ColorPicker — trigger + popover with Color panel. */
export function ColorPicker(props: ColorPickerProps): Element {
  const { value, onValueChange, presets, placeholder = "Pick color", size, class: cls, ...rest } = props;
  const state = useStateValue<string>(value as PropValue<string> | undefined, "#7C3AED", onValueChange as ((v: string) => void) | undefined);
  const open = signal(false);
  const guard = createDismissGuard();

  const current = () => normalizeHex(state.read()) ?? "#000000";

  const panel = h(
    "div",
    { class: "sp-color-picker-panel", role: "dialog", tabindex: "-1" },
    Color({
      value: () => state.read(),
      onValueChange: (hex: string) => state.write(hex),
      presets: presets as string[] | undefined,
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
      h("span", { class: "sp-color-picker-dot", style: () => `background:${current()};` }),
      h("span", { class: "sp-color-picker-value" }, () => current()),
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
