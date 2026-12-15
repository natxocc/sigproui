import { signal } from "sigpro";
import { Color, ColorPicker } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const color = signal("#7C3AED");

export const colorPickerPage: ComponentPage = {
  id: "color-picker",
  title: "ColorPicker",
  description: "Color selection with SV area, hue slider, hex input, eyedropper and presets. Color is the base panel; ColorPicker adds the trigger/popover.",
  playground: {
    options: [],
    render: () =>
      div({ class: "flex flex-col gap-3" }, [
        ColorPicker({
          value: color,
          onValueChange: (v: string) => color(v),
        }),
        p({ class: "demo-state" }, () => `value = ${color()}`),
      ]),
    code: () => `const color = signal("#7C3AED");

ColorPicker({
  value: color,
  onValueChange: (hex) => color(hex),
})`,
  },
  examples: [
    {
      title: "Base Color panel",
      code: `const color = signal("#3B82F6");

Color({
  value: color,
  onValueChange: (hex) => color(hex),
})`,
      element: () => {
        const v = signal("#3B82F6");
        return div({ class: "flex flex-col gap-3" }, [
          Color({ value: v, onValueChange: (hex) => v(hex) }),
          p({ class: "demo-state" }, () => `value = ${v()}`),
        ]);
      },
    },
  ],
  options: [
    { name: "value", type: "string | (() => string)", description: "Selected color (hex)." },
    { name: "onValueChange", type: "(hex: string) => void", description: "Called when the color changes." },
    { name: "presets", type: "string[]", description: "Preset swatches." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger size (ColorPicker)." },
  ],
};
