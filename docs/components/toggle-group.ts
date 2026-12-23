import type { ComponentPage } from "../page.ts";

export const toggleGroupPage: ComponentPage = {
  id: "toggle-group",
  title: "ToggleGroup",
  description: "Joined toggle buttons with single or multiple selection and arrow-key navigation.",
  demos: [
    {
      id: "single",
      label: "Single",
      code: `// import { signal } from "sigpro";
// import { ToggleGroup } from "sigproui";

const align = signal("left");

return ToggleGroup({
  items: [
    { value: "left", label: "Left" },
    { value: "center", label: "Center" },
    { value: "right", label: "Right" },
  ],
  value: align,
  onValueChange: (v) => align(v),
});`,
    },
    {
      id: "multiple",
      label: "Multiple",
      code: `// import { signal } from "sigpro";
// import { ToggleGroup } from "sigproui";

const on = signal(["bold"]);

return ToggleGroup({
  multiple: true,
  items: [
    { value: "bold", label: "Bold" },
    { value: "italic", label: "Italic" },
    { value: "underline", label: "Underline" },
  ],
  value: on,
  onValueChange: (v) => on(v),
});`,
    },
    {
      id: "variants",
      label: "Variants & sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ToggleGroup } from "sigproui";

return div({ class: "flex flex-col gap-3 items-start" }, [
  ToggleGroup({
    variant: "outline",
    items: [
      { value: "left", label: "Left" },
      { value: "center", label: "Center" },
      { value: "right", label: "Right" },
    ],
    value: "left",
  }),
  ToggleGroup({
    size: "sm",
    variant: "outline",
    items: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
      { value: "month", label: "Month" },
    ],
    value: "week",
  }),
  ToggleGroup({
    size: "lg",
    variant: "outline",
    items: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
      { value: "month", label: "Month" },
    ],
    value: "month",
  }),
]);`,
    },
    {
      id: "disabled",
      label: "Disabled",
      code: `// import { ToggleGroup } from "sigproui";

return ToggleGroup({
  variant: "outline",
  items: [
    { value: "left", label: "Left" },
    { value: "center", label: "Center", disabled: true },
    { value: "right", label: "Right" },
  ],
  value: "left",
  disabled: false,
});`,
    },
  ],
  content: {
    type: "—",
    description: "No children: buttons are rendered from items.",
  },
  props: [
    { name: "items", type: "ToggleGroupItem[] | (() => ToggleGroupItem[])", description: "Buttons to render; accepts a getter to swap them reactively.", of: [
      { name: "value", type: "string", description: "Unique value of the item." },
      { name: "label", type: "Child", description: "Visible content. Defaults to the value." },
      { name: "disabled", type: "boolean", description: "Disables the item." },
      { name: "ariaLabel", type: "string | (() => string)", description: "Accessible name for icon-only items." },
      { name: "tooltip", type: "string | (() => string)", description: "Optional tooltip shown on hover/focus." },
    ] },
    { name: "multiple", type: "boolean", default: "false", description: "Allow selecting several items (value/onValueChange use string[])." },
    { name: "value", type: "string | null | (() => …) (single) · string[] | null | (() => …) (multiple)", description: "Controlled selection: a value in single mode, an array in multiple mode." },
    { name: "variant", type: '"default" | "outline"', default: '"default"', description: "Visual style of every toggle." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Size of every toggle." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables every toggle." },
    { name: "itemClass", type: "string | (() => string)", description: "Extra class applied to every toggle button." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void (single) · (value: string[]) => void (multiple)", description: "Called when the selection changes. Single mode emits an empty string when deselected." },
  ],
};
