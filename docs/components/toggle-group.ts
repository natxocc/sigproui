import { ToggleGroup } from "../../src/index.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const toggleGroupProps = (v: Record<string, string>) => ({
  items,
  type: v.type as "single" | "multiple",
  variant: v.variant as "default" | "outline",
});

export const toggleGroupPage: ComponentPage = {
  id: "toggle-group",
  title: "ToggleGroup",
  description: "Group of toggles with single or multiple selection.",
  playground: {
    options: [
      {
        id: "type",
        label: "Selection",
        values: [{ value: "single" }, { value: "multiple" }],
      },
      {
        id: "variant",
        label: "Variant",
        values: [{ value: "default" }, { value: "outline" }],
      },
    ],
    render: (v) => ToggleGroup(toggleGroupProps(v)),
    code: (v) =>
      `ToggleGroup(${propsCode({ type: v.type, variant: v.variant, items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "ToggleGroupItem[]",
      description: "Values, labels and icons for each toggle.",
    },
    {
      name: "type",
      type: '"single" | "multiple"',
      default: '"single"',
      description: "Allows one or several selected.",
    },
    {
      name: "value",
      type: "string | string[] | (() => …)",
      description: "Controlled or initial selection.",
    },
    {
      name: "onValueChange",
      type: "(value) => void",
      description: "Called when the selection changes.",
    },
    {
      name: "variant / size",
      type: '"default" | "outline" / "sm" | "default" | "lg"',
      description: "Style and size shared by the toggles.",
    },
  ],
};
