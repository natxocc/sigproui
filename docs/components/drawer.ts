import { signal } from "sigpro";
import { Button, Drawer } from "../../src/index.ts";
import type { DrawerProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

const drawerProps = (v: Record<string, string>): Record<string, unknown> => ({
  open,
  onOpenChange: (next: boolean) => open(next),
  side: v.side,
  title: "Settings",
  description: "Side panel.",
  children: p("Panel content."),
});

export const drawerPage: ComponentPage = {
  id: "drawer",
  title: "Drawer",
  description:
    "Panel that slides in from any edge. The bottom side shows a drag handle.",
  playground: {
    options: [
      {
        id: "side",
        label: "Side",
        values: [
          { value: "right" },
          { value: "left" },
          { value: "top" },
          { value: "bottom" },
        ],
      },
    ],
    render: (v) => [
      Button({ variant: "outline", onclick: () => open(true) }, "Open drawer"),
      Drawer(drawerProps(v) as unknown as DrawerProps),
    ],
    code: (v) => `Drawer(${propsCode({ ...drawerProps(v), open: "isOpen", onOpenChange: "(v) => isOpen(v)" })})`,
  },
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Open state, usually a signal.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Called when the drawer opens or closes.",
    },
    {
      name: "side",
      type: '"left" | "right" | "top" | "bottom"',
      default: '"bottom"',
      description: "Edge from which the panel enters.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Panel header.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Panel content.",
    },
    {
      name: "dismissible / showClose",
      type: "boolean",
      default: "true",
      description: "Close by clicking outside / close button.",
    },
  ],
};
