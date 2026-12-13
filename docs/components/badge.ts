import { Badge } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const variants = ["default", "secondary", "destructive", "outline"] as const;

const badgeProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
});

export const badgePage: ComponentPage = {
  id: "badge",
  title: "Badge",
  description: "Etiqueta pequeña para estados, contadores y categorías.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: variants.map((value) => ({ value })),
        hint: "Color y borde de la etiqueta.",
      },
    ],
    render: (v) => Badge(badgeProps(v), v.variant),
    code: (v) => `Badge(${propsCode(badgeProps(v))}, "${v.variant}")`,
  },
  examples: [
    {
      title: "Variantes",
      code: `Badge({ variant: "default" }, "Nuevo")
Badge({ variant: "secondary" }, "Beta")
Badge({ variant: "destructive" }, "Error")
Badge({ variant: "outline" }, "Outline")`,
      element: div(
        { class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" },
        variants.map((variant) => Badge({ variant }, variant)),
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "secondary" | "destructive" | "outline"',
      default: '"default"',
      description: "Estilo visual de la etiqueta.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
