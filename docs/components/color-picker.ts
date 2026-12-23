import type { ComponentPage } from "../page.ts";

export const colorPickerPage: ComponentPage = {
  id: "color-picker",
  title: "ColorPicker",
  description: "Color picker: trigger dot + popover around the Color panel. Panel props (value, presets, mode…) are forwarded to Color; see Color for the panel itself.",
  demos: [
    {
      id: "picker",
      label: "ColorPicker",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ColorPicker } from "sigproui";

const color = signal("#7C3AED");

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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ColorPicker } from "sigproui";

const color = signal("#0EA5E9");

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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ColorPicker } from "sigproui";

const color = signal("#22C55E");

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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ColorPicker } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-4" }, [
  ColorPicker({ size: "sm", value: "#7C3AED" }),
  ColorPicker({ value: "#3B82F6" }),
  ColorPicker({ size: "lg", value: "#22C55E" }),
]);`,
    },
    {
      id: "custom-trigger",
      label: "Custom trigger",
      code: `// import { signal } from "sigpro";
// import { Button, ColorPicker } from "sigproui";

const color = signal("#7C3AED");

return ColorPicker({
  value: color,
  onValueChange: (hex) => color(hex),
  trigger: ({ value }) =>
    Button({ variant: "outline" }, () => "Color: " + value()),
});`,
    },
  ],
  props: [
    { name: "mode", type: '"full" | "palette"', default: '"full"', description: "\"palette\" renders only the preset grid and closes the popup after picking." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger size; also scales the popup panel." },
    { name: "trigger", type: "Element | ((state) => Element)", description: "Custom trigger element, or a builder receiving { open, label, isPlaceholder, value } (value is the normalized hex/current color). Default: the dot button. When passed, class/style/rest are ignored." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state; pair with onOpenChange." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the default trigger." },
    { name: "style / …rest", type: "unknown", description: "Other props (style, disabled, id, aria-*, data-*) are forwarded to the default trigger button." },
  ],
  events: [
    { name: "onValueChange", type: "(hex: string) => void", description: "Called when the color changes." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the popup opens or closes." },
  ],
};
