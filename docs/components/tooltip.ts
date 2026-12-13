import { Button, Tooltip } from "../../src/index.ts";
import type { TooltipProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const tooltipProps = (v: Record<string, string>): TooltipProps =>
  ({
    content: v.content === "long" ? "Delete permanently" : "Save changes",
    side: v.side,
    children: Button(
      { size: "icon", "aria-label": "Action" },
      v.content === "long" ? "🗑" : "💾",
    ),
  }) as TooltipProps;

export const tooltipPage: ComponentPage = {
  id: "tooltip",
  title: "Tooltip",
  description: "Short text on hover or focus, connected with aria-describedby.",
  playground: {
    options: [
      {
        id: "content",
        label: "Text",
        values: [
          { value: "short", label: "Short" },
          { value: "long", label: "Long" },
        ],
      },
      {
        id: "side",
        label: "Side",
        values: [
          { value: "top" },
          { value: "bottom" },
          { value: "left" },
          { value: "right" },
        ],
      },
    ],
    render: (v) => div({ class: "flex flex-wrap items-center gap-2" }, [Tooltip(tooltipProps(v))]),
    code: (v) =>
      `Tooltip(${propsCode({ ...tooltipProps(v), children: "Button(…)" })})`,
  },
  options: [
    {
      name: "content",
      type: "Child",
      description: "Text shown by the tooltip.",
    },
    {
      name: "children",
      type: "Element",
      description: "Element that triggers the tooltip on hover/focus.",
    },
    {
      name: "side",
      type: '"top" | "bottom" | "left" | "right"',
      default: '"top"',
      description: "Position relative to the trigger.",
    },
    {
      name: "delay",
      type: "number",
      default: "120",
      description: "Opening delay in ms.",
    },
  ],
};
