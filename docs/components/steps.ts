import { signal } from "sigpro";
import { Button, Steps } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const stepsPage: ComponentPage = {
  id: "steps",
  title: "Steps",
  description: "Step progress indicator.",
  playground: {
    options: [
      {
        id: "orientation",
        label: "Orientation",
        values: [{ value: "horizontal" }, { value: "vertical" }],
      },
    ],
    render: (v) => {
      const step = signal(1);
      const items = [
        { label: "Account", description: "Create account", icon: "👤" },
        { label: "Plan", description: "Choose plan", color: "#8B5CF6" },
        { label: "Done", description: "Start using app" },
      ];
      return div({ class: "flex flex-col gap-4 w-full" }, [
        Steps({ items, value: step, orientation: v.orientation as "horizontal" | "vertical" }),
        div({ class: "flex gap-2" }, [
          Button({ variant: "outline", size: "sm", onclick: () => step(Math.max(0, step() - 1)) }, "Back"),
          Button({ size: "sm", onclick: () => step(Math.min(items.length - 1, step() + 1)) }, "Next"),
        ]),
      ]);
    },
    code: (v) => `const step = signal(1);

Steps({
  items: [
    { label: "Account", description: "Create account", icon: "👤" },
    { label: "Plan", description: "Choose plan", color: "#8B5CF6" },
    { label: "Done", description: "Start using app" },
  ],
  value: step,
  orientation: "${v.orientation}",
})`,
  },
  examples: [],
  options: [
    { name: "items", type: "StepsItem[]", description: "Items ({label, description?, icon?, color?, disabled?})." },
    { name: "value", type: "number | (() => number)", default: "0", description: "Current step index (0-based)." },
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Layout direction." },
  ],
};
