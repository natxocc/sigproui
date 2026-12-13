import { Badge, Button, Spinner } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const spinnerProps = (v: Record<string, string>): Record<string, unknown> => ({
  size: v.size,
});

export const spinnerPage: ComponentPage = {
  id: "spinner",
  title: "Spinner",
  description:
    "Loading indicator with three sizes, useful inside buttons or badges.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [{ value: "sm" }, { value: "default" }, { value: "lg" }],
        default: "default",
      },
    ],
    render: (v) => Spinner(spinnerProps(v)),
    code: (v) => `Spinner(${propsCode(spinnerProps(v))})`,
  },
  examples: [
    {
      title: "Inside other components",
      code: `Button({ disabled: true }, Spinner({ size: "sm" }), "Processing…")
Badge({ variant: "secondary" }, Spinner({ size: "sm" }), "Syncing")`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Button({ disabled: true }, Spinner({ size: "sm" }), "Processing…"),
        Badge(
          { variant: "secondary" },
          Spinner({ size: "sm" }),
          "Syncing",
        ),
      ]),
    },
  ],
  options: [
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Size of the indicator.",
    },
    {
      name: "label",
      type: "string",
      default: '"Loading"',
      description: "Accessible name announced to screen readers.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
