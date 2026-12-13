import { Badge } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const variants = [
  "default",
  "secondary",
  "info",
  "success",
  "warning",
  "error",
  "outline",
] as const;

const badgeProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
});

export const badgePage: ComponentPage = {
  id: "badge",
  title: "Badge",
  description: "Small label for states, counts, and categories.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: variants.map((value) => ({ value })),
        hint: "Label color and border.",
      },
    ],
    render: (v) => Badge(badgeProps(v), v.variant),
    code: (v) => `Badge(${propsCode(badgeProps(v))}, "${v.variant}")`,
  },
  examples: [
    {
      title: "Variants",
      code: `Badge({ variant: "default" }, "New")
Badge({ variant: "secondary" }, "Beta")
Badge({ variant: "info" }, "Info")
Badge({ variant: "success" }, "Success")
Badge({ variant: "warning" }, "Warning")
Badge({ variant: "error" }, "Error")
Badge({ variant: "outline" }, "Outline")`,
      element: div(
        { class: "flex flex-wrap items-center gap-2" },
        variants.map((variant) => Badge({ variant }, variant)),
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "secondary" | "info" | "success" | "warning" | "error" | "outline"',
      default: '"default"',
      description: "Visual style of the label.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
