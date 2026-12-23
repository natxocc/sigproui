import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  { label: "Account", description: "Create account", icon: "👤" },
  { label: "Plan", description: "Choose plan", color: "#8B5CF6" },
  { label: "Done", description: "Start using app" },
];`;

export const stepsPage: ComponentPage = {
  id: "steps",
  title: "Steps",
  description: "Step progress indicator.",
  demos: [
    {
      id: "horizontal",
      label: "Horizontal",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Steps } from "sigproui";

${itemsCode}

const step = signal(1);

return div({ class: "flex flex-col gap-4 w-full" }, [
  Steps({ items, value: step, orientation: "horizontal" }),
  div({ class: "flex gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => step(Math.max(0, step() - 1)) }, "Back"),
    Button({ size: "sm", onclick: () => step(Math.min(items.length - 1, step() + 1)) }, "Next"),
  ]),
]);`,
    },
    {
      id: "vertical",
      label: "Vertical",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Steps } from "sigproui";

${itemsCode}

const step = signal(1);

return div({ class: "flex flex-col gap-4 w-full" }, [
  Steps({ items, value: step, orientation: "vertical" }),
  div({ class: "flex gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => step(Math.max(0, step() - 1)) }, "Back"),
    Button({ size: "sm", onclick: () => step(Math.min(items.length - 1, step() + 1)) }, "Next"),
  ]),
]);`,
    },
    {
      id: "disabled",
      label: "Disabled step",
      code: `// import { Steps } from "sigproui";

return Steps({
  value: 0,
  items: [
    { label: "Account", description: "Create account", icon: "👤" },
    { label: "Plan", description: "Choose plan", disabled: true },
    { label: "Done", description: "Start using app" },
  ],
});`,
    },
    {
      id: "clickable",
      label: "Clickable",
      code: `// import { signal } from "sigpro";
// import { Steps } from "sigproui";

${itemsCode}

const step = signal(0);

return Steps({
  items,
  value: step,
  onValueChange: (v) => step(v),
});`,
    },
  ],
  props: [
    { name: "items", type: "StepsItem[]", description: "One entry per step.", of: [
        { name: "label", type: "Child", description: "Step title." },
        { name: "description", type: "Child", description: "Secondary line under the label." },
        { name: "icon", type: "Child", description: "Custom marker content; defaults to the step number." },
        { name: "color", type: "string", description: "Marker accent color (CSS color)." },
        { name: "disabled", type: "boolean", default: "false", description: "Renders the step dimmed/inactive and ignores clicks." },
      ] },
    { name: "value", type: "number | (() => number)", default: "0", description: "Current step index (0-based)." },
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Layout direction." },
  ],
  events: [
    { name: "onValueChange", type: "(value: number) => void", description: "Called with the clicked step index. Providing it makes enabled steps clickable and keyboard-activatable." },
  ],
};
