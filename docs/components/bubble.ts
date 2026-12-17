import { Bubble } from "../../src/index.ts";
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
  ...(v.reactions === "true" ? { reactions: span("👍") } : {}),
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
    render: (v) => Bubble(bubbleProps(v), v.variant),
    code: (v) =>
      v.reactions === "true"
        ? `Bubble({ variant: "${v.variant}", reactions: span("👍") }, "${v.variant}")`
        : `Bubble(${propsCode({ variant: v.variant })}, "${v.variant}")`,
  },
  examples: [
    {
      title: "All variants",
      code: `Bubble({ variant: "default" }, "default")
Bubble({ variant: "secondary" }, "secondary")
Bubble({ variant: "muted" }, "muted")
Bubble({ variant: "tinted" }, "tinted")
Bubble({ variant: "outline" }, "outline")
Bubble({ variant: "ghost" }, "ghost")
Bubble({ variant: "info" }, "info")
Bubble({ variant: "success" }, "success")
Bubble({ variant: "warning" }, "warning")
Bubble({ variant: "error" }, "error")`,
      element: div(
        { class: "flex flex-wrap items-center gap-2" },
        variants.map((variant) => Bubble({ variant }, variant)),
      ),
    },
    {
      title: "Reactions",
      code: `Bubble({ variant: "secondary", reactions: span("👍 2") }, "Have you checked the log?")`,
      element: Bubble(
        { variant: "secondary", reactions: span("👍 2") },
        "Have you checked the log?",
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
      name: "reactions",
      type: "Child | Child[]",
      description: "Reaction chips anchored to the bubble border.",
    },
  ],
};
