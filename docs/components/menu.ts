import type { ComponentPage, ComponentProp } from "../page.ts";

/** Shared documentation for MenuItem fields — MenuEntry = MenuItem | "-", where
 * the string "-" inserts a separator. Reused by every menu-flavored component
 * (Menu, DropdownMenu, ContextMenu, Menubar, SplitButton, NavigationMenu). */
export const menuItemFields = (): ComponentProp[] => [
  { name: "label", type: "Child", description: "Item text." },
  { name: "onSelect", type: "() => void", description: "Per-item click handler; the component-level onSelect also fires after it (leaf items only)." },
  { name: "shortcut", type: "string", description: "Right-aligned shortcut hint rendered as a Kbd." },
  { name: "checked", type: "boolean", description: "Renders a check beside the label (checkbox/radio style items)." },
  { name: "disabled", type: "boolean", default: "false", description: "Non-interactive row." },
  { name: "separator", type: "boolean", description: "Render as a separator instead of an item (same effect as the \"-\" entry shorthand)." },
  { name: "children", type: "MenuEntry[]", description: "Nested entries, recursively. An item with children is a header that only expands/collapses its subtree." },
  { name: "defaultExpanded", type: "boolean", default: "false", description: "Start with this header expanded." },
];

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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Menu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${flatItemsCode}

return div({ class: "w-64" }, [
  Menu({ items }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Menu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Menu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Drawer, Menu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open drawer"),
  Drawer(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Menu",
    },
    Menu({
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
  ),
]);`,
    },
  ],
  props: [
    { name: "items", type: 'MenuEntry[] | (() => MenuEntry[])', description:
        "One entry per row; the string \"-\" inserts a separator.", of: menuItemFields() },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls item density and text size." },
    { name: "framed", type: "boolean", default: "false", description:
        "Add the floating menu frame (border, shadow, background). Default false: headless, for use inside a drawer/panel. DropdownMenu and ContextMenu pass framed: true internally." },
  ],
  events: [
    { name: "onSelect", type: "(item: MenuItem) => void", description: "Called when a leaf item is selected, after its own onSelect. Headers never trigger it." },
    { name: "items[].onSelect", type: "() => void", description: "Per-item handler." },
  ],
};
