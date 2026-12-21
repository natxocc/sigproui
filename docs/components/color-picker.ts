import type { ComponentPage } from "../page.ts";

export const colorPickerPage: ComponentPage = {
  id: "color-picker",
  title: "ColorPicker",
  isModified: true,
  description: "Color picker: trigger dot + popover around the Color panel. Panel props (value, presets, mode…) are forwarded to Color; see Color for the panel itself.",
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
    { name: "mode", type: '"full" | "palette"', default: '"full"', description: "\"palette\" renders only the preset grid and closes the popup after picking." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger size; also scales the popup panel." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the trigger." },
  ],
  events: [
    { name: "onValueChange", type: "(hex: string) => void", description: "Called when the color changes." },
  ],
};
