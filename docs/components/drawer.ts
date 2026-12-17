import { signal } from "sigpro";
import { Button, Combobox, DatePicker, Drawer, toast } from "../../src/index.ts";
import type { DrawerProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);
const fruit = signal<string | null>(null);
const date = signal<Date | null>(null);

const drawerProps = (v: Record<string, string>): Record<string, unknown> => ({
  open,
  onOpenChange: (next: boolean) => open(next),
  side: v.side,
  title: "Settings",
  description: "Side panel.",
  children: div({ class: "flex flex-col gap-3 items-start" }, [
    p("Panel content."),
    Combobox({
      value: fruit,
      onValueChange: (v: string | null) => fruit(v),
      placeholder: "Select fruit",
      items: [
        { value: "apple", label: "Apple" },
        { value: "banana", label: "Banana" },
        { value: "orange", label: "Orange" },
      ],
    }),
    DatePicker({
      value: date,
      onValueChange: (v: Date | null) => date(v),
      placeholder: "Pick a date",
    }),
    Button({
      variant: "secondary",
      onclick: () => toast({ title: "Toast from drawer", description: "The popup layers should stay above the drawer." }),
    }, "Show toast"),
  ]),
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
          { value: "left" },
          { value: "right" },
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
      default: '"left"',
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
