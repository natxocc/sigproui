import { RadioGroup } from "../../src/index.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "enterprise", label: "Enterprise" },
];

const radioProps = (v: Record<string, string>) => ({
  items,
  value: v.value,
  orientation: v.orientation as "vertical" | "horizontal",
  size: v.size as "sm" | "default" | "lg",
});

export const radioGroupPage: ComponentPage = {
  id: "radio-group",
  title: "RadioGroup",
  description:
    "Radio group based on native inputs: keyboard navigation for free.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [
          { value: "sm", label: "sm" },
          { value: "default", label: "default" },
          { value: "lg", label: "lg" },
        ],
      },
      {
        id: "value",
        label: "Selected",
        values: items.map((item) => ({ value: item.value })),
      },
      {
        id: "orientation",
        label: "Orientation",
        values: [{ value: "vertical" }, { value: "horizontal" }],
      },
    ],
    render: (v) => RadioGroup(radioProps(v)),
    code: (v) =>
      `RadioGroup(${propsCode({ items: "[…]", value: v.value, orientation: v.orientation })})`,
  },
  options: [
    {
      name: "items",
      type: "RadioItem[]",
      description: "Values, labels, and disabled state for each option.",
    },
    {
      name: "value",
      type: "string | null | (() => …)",
      description: "Controlled or initial selection.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "Called when the selection changes.",
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      default: '"vertical"',
      description: "Layout of the group.",
    },
    {
      name: "name",
      type: "string",
      description: "name attribute shared by the radios.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables all options.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Controls the radio control size.",
    },
  ],
};
