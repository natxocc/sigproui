import type { ComponentPage } from "../page.ts";

export const colorPage: ComponentPage = {
  id: "color",
  title: "Color",
  description:
    "Inline color panel: SV square, hue slider, hex input, eyedropper and preset swatches. Use ColorPicker for a trigger + popover.",
  demos: [
    {
      id: "panel",
      label: "Color panel",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Color } from "sigproui";

const color = signal("#3B82F6");

return div({ class: "flex flex-col gap-3 items-start" }, [
  Color({
    value: color,
    onValueChange: (hex) => color(hex),
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "palette",
      label: "Palette mode",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Color } from "sigproui";

const color = signal("#22C55E");

return div({ class: "flex flex-col gap-3 items-start" }, [
  Color({
    mode: "palette",
    value: color,
    onValueChange: (hex) => color(hex),
    presets: ["#0EA5E9", "#22C55E", "#F59E0B", "#EF4444", "#8B5CF6", "#111827"],
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "presets",
      label: "Presets",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Color } from "sigproui";

const color = signal("#0EA5E9");

return div({ class: "flex flex-col gap-3 items-start" }, [
  Color({
    value: color,
    onValueChange: (hex) => color(hex),
    presets: ["#0EA5E9", "#22C55E", "#F59E0B", "#EF4444", "#8B5CF6", "#111827", "transparent"],
  }),
  p({ class: "demo-desc" }, () => "value = " + color()),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Color } from "sigproui";

return div({ class: "flex flex-wrap items-start gap-6" }, [
  Color({ size: "sm", value: "#7C3AED" }),
  Color({ value: "#3B82F6" }),
  Color({ size: "lg", value: "#22C55E" }),
]);`,
    },
  ],
  props: [
    { name: "value", type: "string | (() => string)", description: "Selected color (hex)." },
    { name: "presets", type: "string[]", description: "Preset swatches; \"transparent\" renders as a checkerboard swatch." },
    { name: "mode", type: '"full" | "palette"', default: '"full"', description: "\"palette\" renders only the preset grid (no SV area, hue slider, hex input or eyedropper)." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Panel scale." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the panel." },
  ],
  events: [
    { name: "onValueChange", type: "(hex: string) => void", description: "Called when the color changes." },
  ],
};
