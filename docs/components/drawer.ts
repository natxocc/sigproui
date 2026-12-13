import { signal } from "sigpro";
import { Button, Drawer } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const drawerPage: ComponentPage = {
  id: "drawer",
  title: "Drawer",
  description: "Bottom panel, like a bottom sheet, with a visual drag handle.",
  examples: [
    {
      title: "Share",
      code: `const open = signal(false);

Button({ variant: "outline", onclick: () => open(true) }, "Open drawer")
Drawer({
  open,
  onOpenChange: (v) => open(v),
  title: "Share",
  description: "Bottom sheet with a drag handle.",
  children: p("Drawer content."),
})`,
      element: [
        Button(
          { variant: "outline", onclick: () => open(true) },
          "Open drawer",
        ),
        Drawer({
          open,
          onOpenChange: (v) => open(v),
          title: "Share",
          description: "Bottom sheet with a drag handle.",
          children: p("Drawer content."),
        }),
      ],
    },
  ],
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Open state, usually a signal.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Called when closing or opening.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Accessible panel header.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Drawer content.",
    },
  ],
};
