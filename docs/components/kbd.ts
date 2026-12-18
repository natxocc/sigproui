import type { ComponentPage } from "../page.ts";

export const kbdPage: ComponentPage = {
  id: "kbd",
  title: "Kbd",
  description: "Key or keyboard shortcut.",
  demos: [
    {
      id: "keys",
      label: "Keys",
      code: `return div({ class: "flex flex-wrap items-center gap-2" }, [
  Kbd("⌘"),
  Kbd("K"),
  Kbd("Ctrl + Shift + P"),
]);`,
    },
    {
      id: "shortcut",
      label: "Shortcut",
      code: `return div({ class: "flex items-center gap-2" }, [
  span("Press"),
  Kbd("⌘"),
  Kbd("K"),
  span("to open search"),
]);`,
    },
  ],
  props: [
    { name: "children", type: "Child", description: "Key or shortcut text." },
  ],
};
