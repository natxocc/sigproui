import type { ComponentPage } from "../page.ts";

export const badgePage: ComponentPage = {
  id: "badge",
  title: "Badge",
  description: "Indicator attached to another element (count or dot).",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Badge, Button } from "sigproui";

const variants = ["default", "secondary", "info", "success", "warning", "error"];

return div({ class: "flex flex-wrap items-center gap-8 p-4" },
  variants.map((variant) =>
    Badge({ value: 3, variant }, Button({ variant: "outline" }, variant)),
  ),
);`,
    },
    {
      id: "positions",
      label: "Positions",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, Badge } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-8 p-4" }, [
  Badge({ value: 1, position: "top-right" }, Avatar({ text: "NC" })),
  Badge({ value: 2, position: "top-left" }, Avatar({ text: "NC" })),
  Badge({ value: 3, position: "bottom-right" }, Avatar({ text: "NC" })),
  Badge({ value: 4, position: "bottom-left" }, Avatar({ text: "NC" })),
]);`,
    },
    {
      id: "dots",
      label: "Dots",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, Badge, Button } from "sigproui";

const Bell = () =>
  h("svg", {
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  }, [
    h("path", { d: "M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" }),
    h("path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0" }),
  ]);

return div({ class: "flex items-center gap-8 p-4" }, [
  Badge({ dot: true }, Button({ variant: "ghost", size: "icon", "aria-label": "Notifications" }, Bell())),
  Badge({ dot: true, variant: "success" }, Avatar({ text: "NC" })),
  Badge({ dot: true, variant: "secondary" }, Button({ variant: "outline" }, "Status")),
]);`,
    },
    {
      id: "values",
      label: "Counts & max",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, Badge, Button } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-8 p-4" }, [
  Badge({ value: 0 }, Button({ variant: "outline" }, "Zero hidden")),
  Badge({ value: 0, showZero: true }, Button({ variant: "outline" }, "showZero")),
  Badge({ value: 120, max: 99 }, Button({ variant: "outline" }, "Inbox")),
  Badge({ value: "NEW", variant: "info" }, Avatar({ text: "NC" })),
]);`,
    },
  ],
  content: {
    type: "Child",
    description: "Anchor element the badge is attached to (usually a Button or Avatar). Single positional child: Badge({ value: 3 }, Button(...)).",
  },
  props: [
    { name: "value", type: "number | string | Child | (() => Child)", description: "Count/text to show." },
    { name: "dot", type: "boolean", default: "false", description: "Show a small dot instead of the value." },
    { name: "max", type: "number", default: "99", description: "Caps numeric value (e.g. 99+)." },
    { name: "showZero", type: "boolean", default: "false", description: "Show when numeric value is 0." },
    { name: "variant", type: '"default" | "secondary" | "info" | "success" | "warning" | "error"', default: '"error"', description: "Indicator color." },
    { name: "position", type: '"top-right" | "top-left" | "bottom-right" | "bottom-left"', default: '"top-right"', description: "Corner position." },
  ],
};
