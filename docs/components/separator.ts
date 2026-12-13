import { Separator } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const separatorProps = (v: Record<string, string>): Record<string, unknown> => ({
  orientation: v.orientation,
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
      div({ class: "flex items-center gap-4 h-12" }, [
        span("One"),
        Separator(separatorProps(v)),
        span("Two"),
      ]),
    code: (v) => `Separator(${propsCode(separatorProps(v))})`,
  },
  examples: [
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
  ],
};
