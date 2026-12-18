import type { ComponentPage } from "../page.ts";

const flatItemsCode = `const items = [
  { label: "Home", onSelect: () => toast("Home") },
  { label: "New file", shortcut: "⌘N", onSelect: () => toast("New file") },
  "-",
  { label: "Archive", disabled: true },
];`;

export const menuPage: ComponentPage = {
  id: "menu",
  title: "Menu",
  description:
    "Static list of menu items. Items with children are headers that only expand or collapse, at any depth.",
  demos: [
    {
      id: "flat",
      label: "Flat",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
${flatItemsCode}

return div({ class: "w-64" }, [
  Menu({ items }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
const items = [
  { label: "Edit", shortcut: "⌘E", onSelect: () => toast("Edit") },
  { label: "Duplicate", shortcut: "⌘D", onSelect: () => toast("Duplicate") },
  "-",
  { label: "Archive", disabled: true },
];

return div({ class: "flex flex-wrap items-start gap-4" }, [
  Menu({ items, size: "sm", framed: true }),
  Menu({ items, size: "default", framed: true }),
  Menu({ items, size: "lg", framed: true }),
]);`,
    },
    {
      id: "nested",
      label: "Nested items",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
return div({ class: "w-72" }, [
  Menu({
    framed: true,
    items: [
      {
        label: "Getting started",
        children: [
          { label: "Introduction", onSelect: () => toast("Introduction") },
          {
            label: "Installation",
            children: [
              { label: "npm", onSelect: () => toast("npm") },
              { label: "pnpm", onSelect: () => toast("pnpm") },
            ],
          },
          { label: "Configuration", onSelect: () => toast("Configuration") },
        ],
      },
      {
        label: "Reference",
        defaultExpanded: true,
        children: [
          { label: "Components", onSelect: () => toast("Components") },
          "-",
          { label: "Theming", onSelect: () => toast("Theming") },
        ],
      },
      { label: "Settings", shortcut: "⌘,", onSelect: () => toast("Settings") },
    ],
  }),
]);`,
    },
    {
      id: "drawer",
      label: "Inside a drawer",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open drawer"),
  Drawer({
    open,
    onOpenChange: (v) => open(v),
    title: "Menu",
    children: Menu({
      items: [
        { label: "Home", onSelect: () => { toast("Home"); open(false); } },
        {
          label: "Library",
          children: [
            { label: "Recently added", onSelect: () => { toast("Recently added"); open(false); } },
            { label: "Favorites", onSelect: () => { toast("Favorites"); open(false); } },
          ],
        },
      ],
    }),
  }),
]);`,
    },
  ],
  props: [
    { name: "items", type: "MenuEntry[] | (() => MenuEntry[])", description:
        'Items with label, shortcut, checked, disabled and onSelect; "-" inserts a separator.' },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls item density and text size." },
    { name: "framed", type: "boolean", default: "false", description:
        "Add the floating menu frame (border, shadow, background). Default false: headless, for use inside a drawer/panel. DropdownMenu and ContextMenu pass framed: true internally." },
    { name: "children (MenuItem)", type: "MenuEntry[]", description:
        "Nested entries, recursively. An item with children is a header that only expands/collapses." },
    { name: "defaultExpanded (MenuItem)", type: "boolean", default: "false", description: "Start with this header expanded." },
    { name: "label / shortcut / checked / disabled / separator", type: "MenuItem fields", description: "Leaf item content and state; \"-\" inserts a separator." },
  ],
  events: [
    { name: "onSelect", type: "(item: MenuItem) => void", description: "Called when a leaf item is selected, after its own onSelect. Headers never trigger it." },
    { name: "items[].onSelect", type: "() => void", description: "Per-item handler." },
  ],
};
