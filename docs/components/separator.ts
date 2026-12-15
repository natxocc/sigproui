import { Separator } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const separatorProps = (v: Record<string, string>): Record<string, unknown> => ({
  orientation: v.orientation,
  ...(v.label ? { label: v.label } : {}),
  ...(v.decorative === "true" ? { decorative: true } : {}),
});

export const separatorPage: ComponentPage = {
  id: "separator",
  title: "Separator",
  description: "Horizontal or vertical dividing line.",
  playground: {
    options: [
      {
        id: "orientation",
        label: "Orientation",
        values: [{ value: "horizontal" }, { value: "vertical" }],
        hint: "Vertical needs a container with height.",
      },
      {
        id: "label",
        label: "Label",
        values: [
          { value: "", label: "none" },
          { value: "OR", label: "OR" },
          { value: "More", label: "More" },
        ],
      },
      {
        id: "decorative",
        label: "Decorative",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Hides the separator from screen readers.",
      },
    ],
    render: (v) =>
      v.orientation === "vertical"
        ? div({ class: "flex items-center gap-4 h-12" }, [
            span("One"),
            Separator(separatorProps(v)),
            span("Two"),
          ])
        : div({ class: "flex flex-col gap-3 w-full max-w-64" }, [
            span("Above"),
            Separator(separatorProps(v)),
            span("Below"),
          ]),
    code: (v) => `Separator(${propsCode(separatorProps(v))})`,
  },
  examples: [
    {
      title: "With label",
      code: `Separator({ label: "OR" })`,
      element: Separator({ label: "OR" }),
    },
    {
      title: "Horizontal and vertical",
      code: `Separator()

div({ class: "flex items-center gap-4 h-12" }, [
  span("One"),
  Separator({ orientation: "vertical" }),
  span("Two"),
])`,
      element: [
        Separator(),
        div({ class: "flex items-center gap-4 h-12" }, [
          span("One"),
          Separator({ orientation: "vertical" }),
          span("Two"),
          Separator({ orientation: "vertical" }),
          span("Three"),
        ]),
      ],
    },
  ],
  options: [
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description: "Direction of the line.",
    },
    {
      name: "decorative",
      type: "boolean",
      default: "false",
      description: "If decorative, it is ignored by screen readers.",
    },
    {
      name: "label",
      type: "Child",
      description: "Centered text/label on the separator line.",
    },
  ],
};
