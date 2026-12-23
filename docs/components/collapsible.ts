import type { ComponentPage } from "../page.ts";

export const collapsiblePage: ComponentPage = {
  id: "collapsible",
  title: "Collapsible",
  description: "Collapsible region controlled by a signal.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Collapsible } from "sigproui";

const open = signal(false);

return div({ class: "flex flex-col gap-2" }, [
  Collapsible(
    {
      open,
      onOpenChange: (v) => open(v),
      trigger: "Technical details",
    },
    p("The content is animated and becomes inert while closed."),
  ),
  p({ class: "demo-desc" }, () => "open = " + open()),
]);`,
    },
    {
      id: "initial",
      label: "Initially open",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Collapsible } from "sigproui";

return div({ class: "flex flex-col gap-2" }, [
  Collapsible({ open: true, trigger: "Initially open" }, p("This region starts expanded.")),
  Collapsible({ trigger: "Initially closed" }, p("Click the trigger to reveal this content.")),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Region revealed when the trigger is toggled; passed positionally after the props object.",
  },
  props: [
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled state (reactive getter) or initial state." },
    { name: "trigger", type: "Child", description: "Content of the button that opens the region." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when opening or closing." },
  ],
};
