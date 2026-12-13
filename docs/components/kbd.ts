import { Kbd } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const kbdPage: ComponentPage = {
  id: "kbd",
  title: "Kbd",
  description: "Key or keyboard shortcut.",
  examples: [
    {
      title: "Shortcuts",
      code: `Kbd({}, "⌘")
Kbd({}, "K")
Kbd({}, "Ctrl + Shift + P")`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Kbd({}, "⌘"),
        Kbd({}, "K"),
        Kbd({}, "Ctrl + Shift + P"),
      ]),
    },
  ],
  options: [
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
    {
      name: "children",
      type: "Child",
      description: "Key or shortcut text.",
    },
  ],
};
