import { signal } from "sigpro";
import { Button, Sheet } from "../../src/index.ts";
import type { SheetProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

const sheetProps = (v: Record<string, string>): Record<string, unknown> => ({
  open,
  onOpenChange: (next: boolean) => open(next),
  side: v.side,
  title: "Settings",
  description: "Side panel.",
  children: p("Panel content."),
});

export const sheetPage: ComponentPage = {
  id: "sheet",
  title: "Sheet",
  description:
    "Side panel with entrance animation and closing by clicking outside or pressing Escape.",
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
        hint: "Edge from which the panel enters.",
      },
    ],
    render: (v) => [
      Button({ variant: "outline", onclick: () => open(true) }, "Open sheet"),
      Sheet(sheetProps(v) as unknown as SheetProps),
    ],
    code: (v) => `Sheet(${propsCode({ ...sheetProps(v), open: "isOpen", onOpenChange: "(v) => isOpen(v)" })})`,
  },
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Open state, usually a signal.",
    },
    {
      name: "side",
      type: '"left" | "right" | "top" | "bottom"',
      default: '"right"',
      description: "Edge from which the panel enters.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Accessible panel header.",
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
      description: "Inherited from Dialog: closing from outside and X button.",
    },
  ],
};
