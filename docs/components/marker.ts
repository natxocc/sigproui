import { Marker, Spinner } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const markerProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.variant !== "default" ? { variant: v.variant } : {}),
});

export const markerPage: ComponentPage = {
  id: "marker",
  title: "Marker",
  description:
    "Inline notes, bordered rows, and horizontal or vertical separators.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [
          { value: "default" },
          { value: "border" },
          { value: "separator" },
        ],
        hint: "border adds a bottom line; separator draws lines around the label.",
      },
    ],
    render: (v) =>
      div({ class: "w-full max-w-104" }, [
        Marker(markerProps(v), "Today"),
      ]),
    code: (v) => `Marker(${propsCode(markerProps(v))}, "Today")`,
  },
  examples: [
    {
      title: "With icon and status",
      code: `Marker({ icon: "✓" }, "Explored 4 files")

Marker({ role: "status", icon: Spinner({ size: "sm" }) },
  "Compacting conversation")`,
      element: div(
        { class: "flex flex-col gap-4 w-full max-w-120" },
        [
          Marker({ icon: "✓" }, "Explored 4 files"),
          Marker(
            { role: "status", icon: Spinner({ size: "sm" }) },
            "Compacting conversation",
          ),
        ],
      ),
    },
    {
      title: "Separators",
      code: `Marker({ variant: "separator" }, "Today")
Marker({ variant: "separator", decorative: true })

div({ class: "flex items-center gap-4 h-12" }, [
  span("One"),
  Marker({ variant: "separator", orientation: "vertical" }),
  span("Two"),
])`,
      element: div(
        { class: "flex flex-col gap-4 w-full max-w-96" },
        [
          Marker({ variant: "separator" }, "Today"),
          div({ class: "w-full" }, [
            Marker({ variant: "separator", decorative: true }),
          ]),
          div({ class: "flex items-center gap-4 h-12" }, [
            span("One"),
            Marker({ variant: "separator", orientation: "vertical" }),
            span("Two"),
            Marker({ variant: "separator", orientation: "vertical" }),
            span("Three"),
          ]),
        ],
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "border" | "separator"',
      default: '"default"',
      description: "Note, row with bottom border, or separator.",
    },
    {
      name: "icon",
      type: "Child",
      description: "Decorative icon shown before the content.",
    },
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description: "Separator orientation.",
    },
    {
      name: "decorative",
      type: "boolean",
      default: "false",
      description: "Hides the separator from assistive tech.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Marker content or separator label.",
    },
  ],
};
