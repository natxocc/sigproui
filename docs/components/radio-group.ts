import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "enterprise", label: "Enterprise" },
];`;

export const radioGroupPage: ComponentPage = {
  id: "radio-group",
  title: "RadioGroup",
  description:
    "Radio group based on native inputs: keyboard navigation for free.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { RadioGroup } from "sigproui";

${itemsCode}

const plan = signal("pro");

return div({ class: "flex flex-col gap-2" }, [
  RadioGroup({
    items,
    value: plan,
    onValueChange: (v) => plan(v),
  }),
  p({ class: "demo-desc" }, () => "selected = " + plan()),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { RadioGroup } from "sigproui";

${itemsCode}

return div({ class: "flex flex-col gap-4" }, [
  RadioGroup({ items, value: "pro", size: "sm", orientation: "horizontal" }),
  RadioGroup({ items, value: "pro", orientation: "horizontal" }),
  RadioGroup({ items, value: "pro", size: "lg", orientation: "horizontal" }),
]);`,
    },
    {
      id: "states",
      label: "Orientation & states",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { RadioGroup } from "sigproui";

${itemsCode}

return div({ class: "flex flex-col gap-4" }, [
  RadioGroup({
    items,
    value: "pro",
    orientation: "horizontal",
  }),
  RadioGroup({
    items: [...items, { value: "legacy", label: "Legacy", disabled: true }],
    value: "pro",
  }),
  RadioGroup({
    items,
    value: "pro",
    disabled: true,
  }),
]);`,
    },
  ],
  props: [
    { name: "items", type: "RadioItem[]", description: "One entry per option.", of: [
        { name: "value", type: "string", description: "Option value reported on selection." },
        { name: "label", type: "Child", description: "Option text; defaults to the value." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-selectable option." },
        { name: "id", type: "string", description: "Input id; defaults to a generated one." },
      ] },
    { name: "value", type: "string | null | (() => …)", description: "Controlled or initial selection." },
    { name: "orientation", type: '"vertical" | "horizontal"', default: '"vertical"', description: "Layout of the group." },
    { name: "name", type: "string", description: "name attribute shared by the radios." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables all options." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls the radio control size." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void", description: "Called when the selection changes." },
  ],
};
