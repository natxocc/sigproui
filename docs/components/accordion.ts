import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  {
    value: "q1",
    title: "What is SigPro?",
    content: p("A reactive framework in vanilla JS, with no mandatory build."),
  },
  {
    value: "q2",
    title: "And sigproui?",
    content: p("The component catalog built on its reactivity."),
  },
  {
    value: "q3",
    title: "Disabled section",
    content: p("You shouldn't be able to open me."),
    disabled: true,
  },
];`;

export const accordionPage: ComponentPage = {
  id: "accordion",
  title: "Accordion",
  description: "Expandable sections, single or multiple.",
  demos: [
    {
      id: "single",
      label: "Single",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Accordion } from "sigproui";

${itemsCode}

return Accordion({ value: "q1", items });`,
    },
    {
      id: "multiple",
      label: "Multiple",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Accordion } from "sigproui";

${itemsCode}

return Accordion({ multiple: true, value: ["q1", "q2"], items });`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Accordion } from "sigproui";

return div({ class: "flex flex-col gap-4" }, [
  Accordion({
    size: "sm",
    value: "a",
    items: [{ value: "a", title: "Small", content: p("Small trigger and typography.") }],
  }),
  Accordion({
    value: "b",
    items: [{ value: "b", title: "Default", content: p("Standard trigger and typography.") }],
  }),
  Accordion({
    size: "lg",
    value: "c",
    items: [{ value: "c", title: "Large", content: p("Large trigger and typography.") }],
  }),
]);`,
    },
  ],
  props: [
    { name: "items", type: "AccordionItem[]", description: "One entry per panel.", of: [
        { name: "value", type: "string", description: "Unique value identifying the panel (used by the controlled value)." },
        { name: "title", type: "Child", description: "Header content of the panel." },
        { name: "content", type: "Child", description: "Panel body, rendered when expanded." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-expandable row." },
      ] },
    { name: "multiple", type: "boolean", default: "false", description: "Allow several sections open at a time (value becomes string[])." },
    { name: "collapsible", type: "boolean", default: "true", description: "In single mode, allows closing the open section." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger height and typography. Omit for the standard size." },
    { name: "value", type: "string | null | (() => …) (single) · string[] | (() => …) (multiple)", description: "Controlled state (reactive getter) or initial value." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string | null) => void (single) · (value: string[]) => void (multiple)", description: "Called when the open section(s) change." },
  ],
};
