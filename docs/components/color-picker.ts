import type { ComponentPage } from "../page.ts";

export const colorPickerPage: ComponentPage = {
  id: "color-picker",
  title: "ColorPicker",
  description: "Color selection with SV area, hue slider, hex input, eyedropper and presets. Color is the base panel; ColorPicker adds the trigger/popover. mode: \"palette\" reduces both to a swatch-only grid.",
  demos: [
    {
      id: "picker",
      label: "ColorPicker",
      code: `const color = signal("#7C3AED");

return div({ class: "flex flex-col gap-3 items-start" }, [
  ColorPicker({
    value: color,
    onValueChange: (hex) => color(hex),
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "panel",
      label: "Color panel",
      code: `const color = signal("#3B82F6");

return div({ class: "flex flex-col gap-3 items-start" }, [
  Color({
    value: color,
    onValueChange: (hex) => color(hex),
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "presets",
      label: "Presets",
      code: `const color = signal("#0EA5E9");

return div({ class: "flex flex-col gap-3 items-start" }, [
  ColorPicker({
    value: color,
    onValueChange: (hex) => color(hex),
    presets: ["#0EA5E9", "#22C55E", "#F59E0B", "#EF4444", "#8B5CF6", "#111827"],
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "palette",
      label: "Palette mode",
      code: `const color = signal("#22C55E");

return div({ class: "flex flex-col gap-3 items-start" }, [
  ColorPicker({
    mode: "palette",
    value: color,
    onValueChange: (hex) => color(hex),
    presets: ["#0EA5E9", "#22C55E", "#F59E0B", "#EF4444", "#8B5CF6", "#111827"],
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `return div({ class: "flex flex-wrap items-center gap-4" }, [
  ColorPicker({ size: "sm", value: "#7C3AED" }),
  ColorPicker({ value: "#3B82F6" }),
  ColorPicker({ size: "lg", value: "#22C55E" }),
]);`,
    },
  ],
  props: [
    { name: "value", type: "string | (() => string)", description: "Selected color (hex)." },
    { name: "presets", type: "string[]", description: "Preset swatches." },
    { name: "mode", type: '"full" | "palette"', description: "\"palette\" renders only the preset grid (no SV area, hue slider or hex input). Defaults to \"full\"." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger size; also scales the popup panel and palette (ColorPicker)." },
  ],
  events: [
    { name: "onValueChange", type: "(hex: string) => void", description: "Called when the color changes." },
  ],
};
