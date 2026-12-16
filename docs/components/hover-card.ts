import { h } from "sigpro";
import { Avatar, Button, HoverCard } from "../../src/index.ts";
import type { HoverCardProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const hoverProps = (v: Record<string, string>): HoverCardProps =>
  ({
    children: [
      h("strong", {}, "Ada Lovelace"),
      p({ class: "demo-state" }, "British mathematician, first programmer."),
      Button({ size: "sm", variant: "outline" }, "View profile"),
    ],
    side: v.side,
    trigger: Avatar({ alt: "Ada Lovelace" }),
  }) as HoverCardProps;

export const hoverCardPage: ComponentPage = {
  id: "hover-card",
  title: "HoverCard",
  description:
    "Rich card with interactive content on hover or focus.",
  playground: {
    options: [
      {
        id: "side",
        label: "Side",
        values: [{ value: "bottom" }, { value: "top" }, { value: "right" }],
      },
    ],
    render: (v) => div({ class: "flex flex-wrap items-center gap-2" }, [HoverCard(hoverProps(v))]),
    code: (v) =>
      `HoverCard(${propsCode({ ...hoverProps(v), children: "[…]", trigger: "Avatar(…)" })})`,
  },
  options: [
    {
      name: "children",
      type: "Child | Child[]",
      description: "Rich content (can be interactive).",
    },
    {
      name: "trigger",
      type: "Element",
      description: "Element that triggers the card.",
    },
    {
      name: "side / align",
      type: "position",
      default: '"bottom"',
      description: "Position relative to the trigger.",
    },
    {
      name: "delay",
      type: "number",
      default: "200",
      description: "Opening delay in ms.",
    },
  ],
};
