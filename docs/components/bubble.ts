import { Bubble, BubbleContent, BubbleReactions } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const variants = [
  "default",
  "secondary",
  "muted",
  "tinted",
  "outline",
  "ghost",
  "info",
  "success",
  "warning",
  "error",
] as const;

const bubbleProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  ...(v.reactions === "true"
    ? {
        children: [
          BubbleContent({}, "Have you reviewed the log?"),
          BubbleReactions(
            { "aria-label": "Reactions: like" },
            span({}, "👍"),
          ),
        ],
      }
    : {}),
});

export const bubblePage: ComponentPage = {
  id: "bubble",
  title: "Bubble",
  description:
    "Message surface with emphasis and semantic variants and reactions anchored to the border.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: variants.map((value) => ({ value })),
      },
      {
        id: "reactions",
        label: "Reactions",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
    ],
    render: (v) =>
      v.reactions === "true"
        ? Bubble(bubbleProps(v))
        : Bubble(bubbleProps(v), BubbleContent({}, v.variant)),
    code: (v) =>
      v.reactions === "true"
        ? `Bubble({ variant: "${v.variant}" },\n  BubbleContent({}, "…"),\n  BubbleReactions({}, span({}, "👍")))`
        : `Bubble(${propsCode({ variant: v.variant })}, BubbleContent({}, "${v.variant}"))`,
  },
  examples: [
    {
      title: "All variants",
      code: `Bubble({}, BubbleContent({}, "default"))
Bubble({ variant: "secondary" }, BubbleContent({}, "secondary"))
Bubble({ variant: "muted" }, BubbleContent({}, "muted"))
Bubble({ variant: "tinted" }, BubbleContent({}, "tinted"))
Bubble({ variant: "outline" }, BubbleContent({}, "outline"))
Bubble({ variant: "ghost" }, BubbleContent({}, "ghost"))
Bubble({ variant: "info" }, BubbleContent({}, "info"))
Bubble({ variant: "success" }, BubbleContent({}, "success"))
Bubble({ variant: "warning" }, BubbleContent({}, "warning"))
Bubble({ variant: "error" }, BubbleContent({}, "error"))`,
      element: div(
        { class: "flex flex-wrap items-center gap-2" },
        variants.map((variant) =>
          Bubble({ variant }, BubbleContent({}, variant)),
        ),
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "secondary" | "muted" | "tinted" | "outline" | "ghost" | "info" | "success" | "warning" | "error"',
      default: '"default"',
      description: "Visual emphasis of the bubble.",
    },
    {
      name: "align",
      type: '"start" | "end" | (() => …)',
      default: '"start"',
      description: "Alignment relative to the conversation.",
    },
    {
      name: "BubbleContent",
      type: "BubbleSlotProps",
      description: "Internal surface with the text or content.",
    },
    {
      name: "BubbleReactions",
      type: "{ side?: \"top\" | \"bottom\"; align?: \"start\" | \"end\" }",
      description: "Reactions pill that overlaps the bubble border.",
    },
  ],
};
