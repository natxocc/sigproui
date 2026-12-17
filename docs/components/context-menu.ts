import { ContextMenu, toast } from "../../src/index.ts";
import type { ContextMenuProps, MenuEntry } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items: MenuEntry[] = [
  { label: "Copy", shortcut: "⌘C", onSelect: () => toast("Copied") },
  { label: "Cut", shortcut: "⌘X", onSelect: () => toast("Cut") },
  "-",
  {
    label: "Delete",
    onSelect: () => toast({ title: "Deleted", variant: "error" }),
  },
];

const contextMenuProps = (v: Record<string, string>): ContextMenuProps =>
  ({
    trigger: div({ class: "demo-context", tabindex: "0" }, "Right-click here"),
    items,
    size: v.size as "sm" | "default" | "lg",
  }) as ContextMenuProps;

export const contextMenuPage: ComponentPage = {
  id: "context-menu",
  title: "ContextMenu",
  description:
    "Right-click (or ContextMenu key / Shift+F10) on the test area.",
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
    ],
    render: (v) => ContextMenu(contextMenuProps(v)),
    code: (v) =>
      `ContextMenu(${propsCode({ ...contextMenuProps(v), trigger: "div(…)", items: "[…]" })})`,
  },
  options: [
    {
      name: "trigger",
      type: "Element",
      description: "Element that opens the menu on right-click.",
    },
    {
      name: "items",
      type: "MenuEntry[]",
      description:
        'Items with label, shortcut, checked, disabled, and onSelect; "-" inserts a separator. Items with children expand inline as headers (see Menu).',
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Controls item density and text size.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes for the panel.",
    },
  ],
};
