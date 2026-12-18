import type { ComponentPage } from "../page.ts";

export const spinnerPage: ComponentPage = {
  id: "spinner",
  title: "Spinner",
  description:
    "Loading indicator with three sizes, useful inside buttons or badges.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `return div({ class: "flex flex-wrap items-center gap-4" }, [
  Spinner({ size: "sm" }),
  Spinner(),
  Spinner({ size: "lg" }),
]);`,
    },
    {
      id: "inline",
      label: "Inside components",
      code: `return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({ disabled: true }, [Spinner({ size: "sm" }), "Processing…"]),
  Tag({ variant: "secondary" }, [Spinner({ size: "sm" }), " Syncing"]),
]);`,
    },
  ],
  props: [
    { name: "size", type: '"sm" | "default" | "lg"', description: "Size of the indicator." },
    { name: "label", type: "string", default: '"Loading"', description: "Accessible name announced to screen readers." },
  ],
};
