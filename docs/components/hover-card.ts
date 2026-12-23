import type { ComponentPage } from "../page.ts";

export const hoverCardPage: ComponentPage = {
  id: "hover-card",
  title: "HoverCard",
  description:
    "Rich card with interactive content on hover or focus.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, Button, HoverCard } from "sigproui";

return HoverCard(
  { trigger: Avatar({ alt: "Ada Lovelace" }) },
  [
    h("strong", {}, "Ada Lovelace"),
    p({ class: "demo-desc" }, "British mathematician, first programmer."),
    Button({ size: "sm", variant: "outline" }, "View profile"),
  ],
);`,
    },
    {
      id: "sides",
      label: "Sides",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, HoverCard } from "sigproui";

const card = (title) => [
  h("strong", {}, title),
  p({ class: "demo-desc" }, "Rich content on hover or focus."),
];

return div({ class: "flex flex-wrap items-center gap-4" }, [
  HoverCard(
    { side: "top", trigger: Button({ variant: "outline" }, "Top") },
    card("Top card"),
  ),
  HoverCard(
    { side: "bottom", trigger: Button({ variant: "outline" }, "Bottom") },
    card("Bottom card"),
  ),
  HoverCard(
    { side: "right", trigger: Button({ variant: "outline" }, "Right") },
    card("Right card"),
  ),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Rich panel content revealed on hover/focus (can be interactive); passed positionally after the props object.",
  },
  props: [
    { name: "trigger", type: "Element", description: "Element that triggers the card." },
    { name: "side / align", type: "position", default: '"bottom"', description: "Position relative to the trigger." },
    { name: "delay", type: "number", default: "200", description: "Opening delay in ms." },
    { name: "sideOffset", type: "number", default: "8", description: "Distance from the trigger in px." },
  ],
};
