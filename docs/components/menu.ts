import { signal } from "sigpro";
import { Button, Menu, Sheet, toast } from "../../src/index.ts";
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
        Menu({ items: v.nested === "true" ? nestedItems : flatItems }),
      ]),
    code: (v) =>
      v.nested === "true"
        ? `Menu({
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
        "Menu is a plain static list, so it drops straight into a Sheet panel.",
      code: `const open = signal(false);

Button({ variant: "outline", onclick: () => open(true) }, "Open drawer")

Sheet({
  open,
  onOpenChange: (v) => open(v),
  side: "left",
  title: "Menu",
  children: Menu({ items: [
    { label: "Home", onSelect: () => toast("Home") },
    { label: "Library", children: [
      { label: "Recently added", onSelect: () => toast("Recently added") },
      { label: "Favorites", onSelect: () => toast("Favorites") },
    ]},
  ]}),
})`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Button({ variant: "outline", onclick: () => drawerOpen(true) }, "Open drawer"),
        Sheet({
          open: drawerOpen,
          onOpenChange: (v: boolean) => drawerOpen(v),
          side: "left",
          title: "Menu",
          children: Menu({
            items: [
              { label: "Home", onSelect: () => toast("Home") },
              {
                label: "Library",
                children: [
                  { label: "Recently added", onSelect: () => toast("Recently added") },
                  { label: "Favorites", onSelect: () => toast("Favorites") },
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
