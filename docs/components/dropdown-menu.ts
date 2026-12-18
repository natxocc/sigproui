import type { ComponentPage } from "../page.ts";

export const dropdownMenuPage: ComponentPage = {
  id: "dropdown-menu",
  title: "DropdownMenu",
  description:
    "Menu with separators, shortcuts, checkable items and keyboard navigation.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
const items = [
  { label: "Edit", shortcut: "⌘E", onSelect: () => toast("Edit") },
  { label: "Duplicate", shortcut: "⌘D", onSelect: () => toast("Duplicate") },
  "-",
  { label: "Show sidebar", checked: true },
  { label: "Archive", disabled: true },
];

return DropdownMenu({
  trigger: Button({ variant: "outline" }, "Actions"),
  items,
});`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
const items = [
  { label: "Edit", onSelect: () => toast("Edit") },
  { label: "Duplicate", onSelect: () => toast("Duplicate") },
  "-",
  { label: "Archive", disabled: true },
];

return div({ class: "flex flex-wrap items-center gap-2" }, [
  DropdownMenu({ trigger: Button({ variant: "outline", size: "sm" }, "Small"), items, size: "sm" }),
  DropdownMenu({ trigger: Button({ variant: "outline" }, "Default"), items }),
  DropdownMenu({ trigger: Button({ variant: "outline", size: "lg" }, "Large"), items, size: "lg" }),
]);`,
    },
    {
      id: "placement",
      label: "Placement",
      code: `const items = [
  { label: "Edit" },
  { label: "Duplicate" },
  "-",
  { label: "Archive", disabled: true },
];

return div({ class: "flex flex-wrap items-center gap-8 p-8" }, [
  DropdownMenu({
    trigger: Button({ variant: "outline" }, "Top / end"),
    items,
    side: "top",
    align: "end",
  }),
  DropdownMenu({
    trigger: Button({ variant: "outline" }, "Bottom / start"),
    items,
  }),
]);`,
    },
  ],
  props: [
    { name: "trigger", type: "Element", description: "Element that opens the menu." },
    { name: "items", type: "MenuEntry[]", description:
        'Items with label, shortcut, checked, disabled and onSelect; "-" inserts a separator. Items with children expand inline as headers (see Menu).' },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls item density and text size." },
    { name: "side / align / sideOffset", type: "position", description: "Where the menu appears relative to the trigger." },
  ],
  events: [
    { name: "items[].onSelect", type: "() => void", description: "Per-item handler; headers with children never trigger it." },
  ],
};
