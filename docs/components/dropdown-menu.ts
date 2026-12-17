import { Button, DropdownMenu, toast } from "../../src/index.ts";
import type { DropdownMenuProps, MenuEntry } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const menuItems: MenuEntry[] = [
  { label: "Edit", shortcut: "⌘E", onSelect: () => toast("Edit") },
  { label: "Duplicate", shortcut: "⌘D", onSelect: () => toast("Duplicate") },
  "-",
  { label: "Show sidebar", checked: true },
  { label: "Archive", disabled: true },
];

const dropdownProps = (v: Record<string, string>): DropdownMenuProps =>
  ({
    trigger: Button({ variant: "outline" }, "Actions"),
    items: menuItems,
    side: v.side,
    align: v.align,
    size: v.size as "sm" | "default" | "lg",
  }) as DropdownMenuProps;

export const dropdownMenuPage: ComponentPage = {
  id: "dropdown-menu",
  title: "DropdownMenu",
  description:
    "Menu with separators, shortcuts, checkable items and keyboard navigation.",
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
        id: "side",
        label: "Side",
        values: [{ value: "bottom" }, { value: "top" }],
      },
      {
        id: "align",
        label: "Alignment",
        values: [{ value: "start" }, { value: "center" }, { value: "end" }],
      },
    ],
    render: (v) => div({ class: "flex flex-wrap items-center gap-2" }, [DropdownMenu(dropdownProps(v))]),
    code: (v) =>
      `DropdownMenu(${propsCode({ ...dropdownProps(v), trigger: "Button(…)", items: "[…]" })})`,
  },
  options: [
    {
      name: "trigger",
      type: "Element",
      description: "Element that opens the menu.",
    },
    {
      name: "items",
      type: "MenuEntry[]",
      description:
        'Items with label, shortcut, checked, disabled and onSelect; "-" inserts a separator. Items with children expand inline as headers (see Menu).',
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Controls item density and text size.",
    },
    {
      name: "side / align / sideOffset",
      type: "position",
      description: "Where the menu appears relative to the trigger.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra panel classes.",
    },
  ],
};
