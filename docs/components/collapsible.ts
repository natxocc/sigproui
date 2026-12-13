import { signal } from "sigpro";
import { Collapsible } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const collapsiblePage: ComponentPage = {
  id: "collapsible",
  title: "Collapsible",
  description: "Collapsible region controlled by a signal.",
  examples: [
    {
      title: "Technical details",
      code: `const open = signal(false);

Collapsible({
  open,
  onOpenChange: (v) => open(v),
  trigger: "Technical details",
  children: p("Hidden content…"),
})`,
      element: [
        Collapsible({
          open,
          onOpenChange: (v) => open(v),
          trigger: "Technical details",
          children: p("The content is animated and becomes inert while closed."),
        }),
        p({ class: "demo-state" }, () => `open = ${open()}`),
      ],
    },
  ],
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Controlled state (reactive getter) or initial state.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Called when opening or closing.",
    },
    {
      name: "trigger",
      type: "Child",
      description: "Content of the button that opens the region.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Collapsible content.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
