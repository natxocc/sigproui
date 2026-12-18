import type { ComponentPage } from "../page.ts";

export const collapsiblePage: ComponentPage = {
  id: "collapsible",
  title: "Collapsible",
  description: "Collapsible region controlled by a signal.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `const open = signal(false);

return div({ class: "flex flex-col gap-2" }, [
  Collapsible({
    open,
    onOpenChange: (v) => open(v),
    trigger: "Technical details",
    children: p("The content is animated and becomes inert while closed."),
  }),
  p({ class: "demo-desc" }, () => "open = " + open()),
]);`,
    },
    {
      id: "initial",
      label: "Initially open",
      code: `return div({ class: "flex flex-col gap-2" }, [
  Collapsible({
    open: true,
    trigger: "Initially open",
    children: p("This region starts expanded."),
  }),
  Collapsible({
    trigger: "Initially closed",
    children: p("Click the trigger to reveal this content."),
  }),
]);`,
    },
  ],
  props: [
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled state (reactive getter) or initial state." },
    { name: "trigger", type: "Child", description: "Content of the button that opens the region." },
    { name: "children", type: "Child | Child[]", description: "Collapsible content." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when opening or closing." },
  ],
};
