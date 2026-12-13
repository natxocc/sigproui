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
  "destructive",
] as const;

const bubbleProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  ...(v.reactions === "true"
    ? {
        children: [
          BubbleContent({}, "¿Has revisado el registro?"),
          BubbleReactions(
            { "aria-label": "Reacciones: me gusta" },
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
    "Superficie de un mensaje con siete variantes de énfasis y reacciones ancladas al borde.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: variants.map((value) => ({ value })),
      },
      {
        id: "reactions",
        label: "Reacciones",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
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
      title: "Todas las variantes",
      code: `Bubble({}, BubbleContent({}, "default"))
Bubble({ variant: "secondary" }, BubbleContent({}, "secondary"))
Bubble({ variant: "muted" }, BubbleContent({}, "muted"))
Bubble({ variant: "tinted" }, BubbleContent({}, "tinted"))
Bubble({ variant: "outline" }, BubbleContent({}, "outline"))
Bubble({ variant: "ghost" }, BubbleContent({}, "ghost"))
Bubble({ variant: "destructive" }, BubbleContent({}, "destructive"))`,
      element: div(
        { class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" },
        variants.map((variant) =>
          Bubble({ variant }, BubbleContent({}, variant)),
        ),
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "secondary" | "muted" | "tinted" | "outline" | "ghost" | "destructive"',
      default: '"default"',
      description: "Énfasis visual del bubble.",
    },
    {
      name: "align",
      type: '"start" | "end" | (() => …)',
      default: '"start"',
      description: "Alineación respecto a la conversación.",
    },
    {
      name: "BubbleContent",
      type: "BubbleSlotProps",
      description: "Superficie interna con el texto o contenido.",
    },
    {
      name: "BubbleReactions",
      type: "{ side?: \"top\" | \"bottom\"; align?: \"start\" | \"end\" }",
      description: "Píldora de reacciones que solapa el borde del bubble.",
    },
  ],
};
