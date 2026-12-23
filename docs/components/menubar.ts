import type { ComponentPage } from "../page.ts";
import { menuItemFields } from "./menu.ts";

export const menubarPage: ComponentPage = {
  id: "menubar",
  title: "Menubar",
  description: "Application menu bar with submenus and shortcuts.",
  demos: [
    {
      id: "menus",
      label: "Application menus",
      code: `// import { Menubar, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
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
        'One entry per top-level menu; each menu carries its own items list.', of: [
          { name: "label", type: "string", description: "Top-level menu title." },
          { name: "items", type: 'MenuEntry[]', description: 'Rows of this menu; the string "-" inserts a separator.', of: menuItemFields() },
        ] },
  ],
  events: [
    { name: "menus[].items[].onSelect", type: "() => void", description: "Per-item handler; headers with children never trigger it." },
  ],
};
