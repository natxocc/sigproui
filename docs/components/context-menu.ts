import { ContextMenu, toast } from "../../src/index.ts";
import type { MenuEntry } from "../../src/index.ts";
import { div } from "../dom.ts";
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

export const contextMenuPage: ComponentPage = {
  id: "context-menu",
  title: "ContextMenu",
  description:
    "Right-click (or ContextMenu key / Shift+F10) on the test area.",
  examples: [
    {
      title: "Context menu",
      code: `ContextMenu({
  trigger: div({ class: "drop-zone", tabindex: "0" }, "Right-click here"),
  items: [
    { label: "Copy", shortcut: "⌘C", onSelect: copy },
    "-",
    { label: "Delete", onSelect: remove },
  ],
})`,
      element: ContextMenu({
        trigger: div(
          { class: "demo-context", tabindex: "0" },
          "Right-click here",
        ),
        items,
      }),
    },
  ],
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
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes for the panel.",
    },
  ],
};
