import { ButtonGroup } from "../../src/index.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const buttonGroupProps = (v: Record<string, string>) => ({
  items,
  variant: v.variant as "default" | "outline",
});

export const buttonGroupPage: ComponentPage = {
  id: "button-group",
  title: "ButtonGroup",
  description:
    "Group of buttons rendered together.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [{ value: "default" }, { value: "outline" }],
      },
    ],
    render: (v) => ButtonGroup(buttonGroupProps(v)),
    code: (v) =>
      `ButtonGroup(${propsCode({ variant: v.variant, items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "ButtonGroupItem[]",
      description: "Values and labels for each button.",
    },
    {
      name: "variant",
      type: '"default" | "outline"',
      default: '"default"',
      description: "Shared style for all buttons.",
    },
  ],
};
