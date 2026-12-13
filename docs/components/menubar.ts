import { Menubar, toast } from "../../src/index.ts";
import type { MenubarMenu } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const menus: MenubarMenu[] = [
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

export const menubarPage: ComponentPage = {
  id: "menubar",
  title: "Menubar",
  description: "Application menu bar with submenus and shortcuts.",
  examples: [
    {
      title: "Application menus",
      code: `Menubar({
  menus: [
    { label: "File", items: [
      { label: "New", shortcut: "⌘N", onSelect: create },
      "-",
      { label: "Exit", onSelect: quit },
    ]},
    { label: "Edit", items: [
      { label: "Undo", shortcut: "⌘Z" },
      { label: "Redo", shortcut: "⇧⌘Z", disabled: true },
    ]},
  ],
})`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [Menubar({ menus })]),
    },
  ],
  options: [
    {
      name: "menus",
      type: "MenubarMenu[]",
      description:
        'Each menu with label and items (label, shortcut, checked, disabled, onSelect); "-" separates.',
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
