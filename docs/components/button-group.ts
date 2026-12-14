import { ButtonGroup } from "../../src/index.ts";
import { div } from "../dom.ts";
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
    "Group of buttons rendered together; every button shares the same variant and size.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [{ value: "default" }, { value: "outline" }],
      },
    ],
    render: (v) => div({ class: "flex items-center gap-2" }, [ButtonGroup(buttonGroupProps(v))]),
    code: (v) => `ButtonGroup(${propsCode({ variant: v.variant, items: "[…]" })})`,
  },
  examples: [
    {
      title: "Default group",
      code: `ButtonGroup({ items: [\n  { value: "a", label: "A" },\n  { value: "b", label: "B" },\n  { value: "c", label: "C" },\n] })`,
      element: div({ class: "flex items-center gap-2" }, [
        ButtonGroup({
          items: [
            { value: "a", label: "A" },
            { value: "b", label: "B" },
            { value: "c", label: "C" },
          ],
        }),
      ]),
    },
    {
      title: "With a disabled item",
      description:
        "Disabled items are skipped by their click handler.",
      code: `ButtonGroup({ items: [\n  { value: "a", label: "A" },\n  { value: "b", label: "B", disabled: true },\n  { value: "c", label: "C" },\n] })`,
      element: div({ class: "flex items-center gap-2" }, [
        ButtonGroup({
          items: [
            { value: "a", label: "A" },
            { value: "b", label: "B", disabled: true },
            { value: "c", label: "C" },
          ],
        }),
      ]),
    },
  ],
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
