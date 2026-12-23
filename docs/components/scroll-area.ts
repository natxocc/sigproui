import type { ComponentPage } from "../page.ts";

export const scrollAreaPage: ComponentPage = {
  id: "scroll-area",
  title: "ScrollArea",
  description: "Scrollable viewport with a thin, theme-aware scrollbar.",
  demos: [
    {
      id: "vertical",
      label: "Vertical",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ScrollArea } from "sigproui";

return ScrollArea(
  {
    class: "w-full max-w-72",
    style: "height: 11rem; padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius);",
  },
  div({ class: "flex flex-col gap-2" }, Array.from({ length: 12 }, (_, i) =>
    div({}, "Row " + (i + 1)),
  )),
);`,
    },
    {
      id: "horizontal",
      label: "Horizontal",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ScrollArea } from "sigproui";

return ScrollArea(
  {
    orientation: "horizontal",
    class: "w-full max-w-72",
    style: "padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius);",
  },
  div({ class: "flex gap-2", style: "width: max-content" }, Array.from({ length: 12 }, (_, i) =>
    div({ style: "padding: 0.375rem 0.75rem; background: var(--muted); border-radius: var(--radius); white-space: nowrap;" }, "Item " + (i + 1)),
  )),
);`,
    },
    {
      id: "both",
      label: "Both axes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ScrollArea } from "sigproui";

return ScrollArea(
  {
    orientation: "both",
    class: "w-full max-w-72",
    style: "height: 9rem; padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius);",
  },
  div({ style: "display: grid; grid-template-columns: repeat(8, 5rem); gap: 0.5rem;" }, Array.from({ length: 64 }, (_, i) =>
    div({ style: "padding: 0.5rem; background: var(--muted); border-radius: calc(var(--radius) * 0.5); font-size: 0.75rem; text-align: center;" }, String(i + 1)),
  )),
);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Scrollable content; constrain the viewport size via class or style (e.g. height).",
  },
  props: [
    { name: "orientation", type: '"vertical" | "horizontal" | "both"', default: '"vertical"', description: "Axes that scroll." },
  ],
};
