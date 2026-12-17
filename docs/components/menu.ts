import { signal } from "sigpro";
import { Button, Drawer, Menu, toast } from "../../src/index.ts";
import type { MenuEntry } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const flatItems: MenuEntry[] = [
  { label: "Home", onSelect: () => toast("Home") },
  { label: "New file", shortcut: "⌘N", onSelect: () => toast("New file") },
  "-",
  { label: "Archive", disabled: true },
];

const nestedItems: MenuEntry[] = [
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
];

const drawerOpen = signal(false);

export const menuPage: ComponentPage = {
  id: "menu",
  title: "Menu",
  description:
    "Static list of menu items. Items with children are headers that only expand or collapse, at any depth.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [
          { value: "sm", label: "sm" },
          { value: "default", label: "default" },
          { value: "lg", label: "lg" },
        ],
      },
      {
        id: "nested",
        label: "Nested",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Headers with children only expand; leaf items run their onSelect.",
      },
    ],
    render: (v) =>
      div({ class: "w-64" }, [
        Menu({
          size: v.size as "sm" | "default" | "lg",
          items: v.nested === "true" ? nestedItems : flatItems,
        }),
      ]),
    code: (v) =>
      v.nested === "true"
        ? `Menu({
  size: "${v.size}",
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
})`
        : `Menu({
  size: "${v.size}",
  items: [
    { label: "Home", onSelect: () => toast("Home") },
    { label: "New file", shortcut: "⌘N", onSelect: () => toast("New file") },
    "-",
    { label: "Archive", disabled: true },
  ],
})`,
  },
  examples: [
    {
      title: "Nested items",
      description:
        "Headers never select — they only expand. Reference starts expanded via defaultExpanded.",
      code: `Menu({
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
})`,
      element: div({ class: "w-72" }, [
        Menu({ items: nestedItems }),
      ]),
    },
    {
      title: "Inside a drawer",
      description:
        "Close the drawer from leaf items via their onSelect; headers only expand, so opening a submenu never closes it.",
      code: `const open = signal(false);

Button({ variant: "outline", onclick: () => open(true) }, "Open drawer")

Drawer({
  open,
  onOpenChange: (v) => open(v),
  title: "Menu",
  children: Menu({ items: [
    { label: "Home", onSelect: () => { toast("Home"); open(false); } },
    { label: "Library", children: [
      // Expanding this header never closes the drawer; only leaf selection does.
      { label: "Recently added", onSelect: () => { toast("Recently added"); open(false); } },
      { label: "Favorites", onSelect: () => { toast("Favorites"); open(false); } },
    ]},
  ]}),
})`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Button({ variant: "outline", onclick: () => drawerOpen(true) }, "Open drawer"),
        Drawer({
          open: drawerOpen,
          onOpenChange: (v: boolean) => drawerOpen(v),
          title: "Menu",
          children: Menu({
            items: [
              { label: "Home", onSelect: () => { toast("Home"); drawerOpen(false); } },
              {
                label: "Library",
                children: [
                  { label: "Recently added", onSelect: () => { toast("Recently added"); drawerOpen(false); } },
                  { label: "Favorites", onSelect: () => { toast("Favorites"); drawerOpen(false); } },
                ],
              },
            ],
          }),
        }),
      ]),
    },
  ],
  options: [
    {
      name: "items",
      type: "MenuEntry[] | (() => MenuEntry[])",
      description:
        'Items with label, shortcut, checked, disabled and onSelect; "-" inserts a separator.',
    },
    {
      name: "onSelect",
      type: "(item: MenuItem) => void",
      description:
        "Called when a leaf item is selected, after its own onSelect. Headers never trigger it.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Controls item density and text size.",
    },
    {
      name: "framed",
      type: "boolean",
      default: "false",
      description:
        "Add the floating menu frame (border, shadow, background). Default false: headless, for use inside a drawer/panel. DropdownMenu and ContextMenu pass framed: true internally.",
    },
    {
      name: "children (MenuItem)",
      type: "MenuEntry[]",
      description:
        "Nested entries, recursively. An item with children is a header that only expands/collapses.",
    },
    {
      name: "defaultExpanded (MenuItem)",
      type: "boolean",
      default: "false",
      description: "Start with this header expanded.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra panel classes.",
    },
  ],
};
