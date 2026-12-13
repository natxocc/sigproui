import { Kbd } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const kbdPage: ComponentPage = {
  id: "kbd",
  title: "Kbd",
  description: "Tecla o atajo de teclado.",
  examples: [
    {
      title: "Atajos",
      code: `Kbd({}, "⌘")
Kbd({}, "K")
Kbd({}, "Ctrl + Shift + P")`,
      element: div({ class: "demo-row" }, [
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
      description: "Clases extra; se combinan con las internas.",
    },
    {
      name: "children",
      type: "Child",
      description: "Texto de la tecla o atajo.",
    },
  ],
};
