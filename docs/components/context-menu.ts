import type { ComponentPage } from "../page.ts";
import { menuItemFields } from "./menu.ts";

const boxStyle =
  "display:grid; place-items:center; width:14rem; height:6rem; border:1px dashed var(--border); border-radius:var(--radius); color:var(--muted-foreground); font-size:.85rem; user-select:none;";

export const contextMenuPage: ComponentPage = {
  id: "context-menu",
  title: "ContextMenu",
  description:
    "Right-click (or ContextMenu key / Shift+F10) on the test area.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ContextMenu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
const items = [
  { label: "Copy", shortcut: "⌘C", onSelect: () => toast("Copied") },
  { label: "Cut", shortcut: "⌘X", onSelect: () => toast("Cut") },
  "-",
  { label: "Delete", onSelect: () => toast({ title: "Deleted", variant: "error" }) },
];

return ContextMenu({
  trigger: div({ tabindex: "0", style: "${boxStyle}" }, "Right-click here"),
  items,
});`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ContextMenu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
const items = [
  { label: "Copy", shortcut: "⌘C", onSelect: () => toast("Copied") },
  { label: "Delete", onSelect: () => toast({ title: "Deleted", variant: "error" }) },
];

const box = (text) =>
  div({ tabindex: "0", style: "${boxStyle}" }, text);

return div({ class: "flex flex-wrap gap-4" }, [
  ContextMenu({ trigger: box("Small — right-click"), items, size: "sm" }),
  ContextMenu({ trigger: box("Default — right-click"), items }),
  ContextMenu({ trigger: box("Large — right-click"), items, size: "lg" }),
]);`,
    },
    {
      id: "states",
      label: "Checked & disabled",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ContextMenu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
return ContextMenu({
  trigger: div({ tabindex: "0", style: "${boxStyle}" }, "Right-click here"),
  items: [
    { label: "Show grid", checked: true, onSelect: () => toast("Show grid") },
    { label: "Snap to guides", checked: false, onSelect: () => toast("Snap to guides") },
    "-",
    { label: "Reset", disabled: true },
  ],
});`,
    },
  ],
  props: [
    { name: "trigger", type: "Element", description: "Element that opens the menu on right-click." },
    { name: "items", type: 'MenuEntry[]', description:
        'One entry per row; the string "-" inserts a separator.', of: menuItemFields() },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls item density and text size." },
  ],
  events: [
    { name: "items[].onSelect", type: "() => void", description: "Per-item handler; headers with children never trigger it." },
  ],
};
