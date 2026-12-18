import type { ComponentPage } from "../page.ts";

export const menubarPage: ComponentPage = {
  id: "menubar",
  title: "Menubar",
  description: "Application menu bar with submenus and shortcuts.",
  demos: [
    {
      id: "menus",
      label: "Application menus",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
const menus = [
  {
    label: "File",
    items: [
      { label: "New", shortcut: "⌘N", onSelect: () => toast("New") },
      { label: "Open…", shortcut: "⌘O", onSelect: () => toast("Open") },
      "-",
      { label: "Exit", onSelect: () => toast("Exit") },
    ],
  },
  {
    label: "Edit",
    items: [
      { label: "Undo", shortcut: "⌘Z", onSelect: () => toast("Undo") },
      { label: "Redo", shortcut: "⇧⌘Z", disabled: true },
    ],
  },
  {
    label: "View",
    items: [
      { label: "Sidebar", checked: true },
      { label: "Full screen" },
    ],
  },
];

return Menubar({ menus });`,
    },
  ],
  props: [
    { name: "menus", type: "MenubarMenu[]", description:
        'Each menu with label and items (label, shortcut, checked, disabled, onSelect); "-" separates.' },
    { name: "MenubarMenu fields", type: "{ label: string; items: MenuEntry[] }", description: "Each menu label and its items (label, shortcut, checked, disabled, onSelect, children…)." },
  ],
  events: [
    { name: "menus[].items[].onSelect", type: "() => void", description: "Per-item handler; headers with children never trigger it." },
  ],
};
