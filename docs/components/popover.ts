import { Button, Input, Label, Popover } from "../../src/index.ts";
import type { PopoverProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const popoverProps = (v: Record<string, string>): PopoverProps =>
  ({
    trigger: Button({ variant: "outline" }, "Open popover"),
    autoFocus: v.autoFocus === "true",
    side: v.side,
    content: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
      Label({ htmlFor: "pop-name" }, "Name"),
      Input({ id: "pop-name", placeholder: "Ada Lovelace" }),
      p({ class: "demo-state" }, "Content can be interactive."),
    ]),
  }) as PopoverProps;

export const popoverPage: ComponentPage = {
  id: "popover",
  title: "Popover",
  description:
    "Floating panel anchored to the trigger, with close on outside click or Escape.",
  playground: {
    options: [
      {
        id: "autoFocus",
        label: "Auto focus",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
        hint: "Focuses the first field when opened.",
      },
      {
        id: "side",
        label: "Side",
        values: [{ value: "bottom" }, { value: "top" }],
      },
    ],
    render: (v) => div({ class: "flex flex-wrap items-center gap-2" }, [Popover(popoverProps(v))]),
    code: (v) =>
      `Popover(${propsCode({ ...popoverProps(v), trigger: "Button(…)", content: "div(…)" })})`,
  },
  options: [
    {
      name: "trigger",
      type: "Element",
      description: "Anchor element (usually a Button).",
    },
    {
      name: "content / children",
      type: "Child | Child[]",
      description: "Panel content.",
    },
    {
      name: "open / onOpenChange",
      type: "boolean | (() => boolean) and callback",
      description: "Optional controlled state.",
    },
    {
      name: "autoFocus",
      type: "boolean",
      default: "false",
      description: "Focuses the first interactive element when opened.",
    },
    {
      name: "side / align",
      type: '"top" | "bottom" | "left" | "right" and alignment',
      description: "Position relative to the trigger.",
    },
  ],
};
