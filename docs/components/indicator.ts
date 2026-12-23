import type { ComponentPage } from "../page.ts";

export const indicatorPage: ComponentPage = {
  id: "indicator",
  title: "Indicator",
  description:
    "Small status dot, optionally with a label. Use it for presence, live/sync state, or semantic status. For a counter attached to another element use Badge.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Indicator } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-4" }, [
  Indicator({ variant: "success", label: "Online" }),
  Indicator({ variant: "warning", label: "Away" }),
  Indicator({ variant: "error", label: "Offline" }),
  Indicator({ variant: "info", label: "Syncing", pulse: true }),
  Indicator({ variant: "neutral", label: "Idle" }),
]);`,
    },
    {
      id: "dots",
      label: "Dot only",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Indicator } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-4" }, [
  Indicator({ variant: "success", "aria-label": "Online" }),
  Indicator({ variant: "warning", "aria-label": "Away" }),
  Indicator({ variant: "error", "aria-label": "Error" }),
  Indicator({ variant: "info", pulse: true, "aria-label": "Live" }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Indicator } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-4" }, [
  Indicator({ size: "sm", variant: "success", label: "Small" }),
  Indicator({ variant: "success", label: "Default" }),
  Indicator({ size: "lg", variant: "success", label: "Large" }),
]);`,
    },
    {
      id: "with-avatar",
      label: "With Avatar",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, Indicator } from "sigproui";

const users = [
  { name: "Ana López", initials: "AL", status: "success", label: "Online" },
  { name: "Bruno Díaz", initials: "BD", status: "warning", label: "Away" },
  { name: "Carla Mena", initials: "CM", status: "neutral", label: "Offline" },
];

return div({ class: "flex flex-col gap-3", style: "max-width:16rem;" },
  users.map((u) =>
    div({ class: "flex items-center gap-3" }, [
      Avatar({ text: u.initials, alt: u.name }),
      div({ class: "flex flex-col gap-0.5 min-w-0" }, [
        span({ class: "text-sm font-medium" }, u.name),
        Indicator({ variant: u.status, size: "sm", label: u.label }),
      ]),
    ]),
  ),
);`,
    },
    {
      id: "in-context",
      label: "In context",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Card, Indicator, Item } from "sigproui";

return Card({ title: "Team" },
  div({ class: "flex flex-col" }, [
    Item({
      leading: { text: "AN", alt: "Ana López" },
      title: "Ana López",
      subtitle: "Design",
      trailing: Indicator({ variant: "success", label: "Online" }),
    }),
    Item({
      leading: { text: "BR", alt: "Bruno Díaz" },
      title: "Bruno Díaz",
      subtitle: "Engineering",
      trailing: Indicator({ variant: "info", pulse: true, label: "In a call" }),
    }),
    Item({
      leading: { text: "CM", alt: "Carla Mena" },
      title: "Carla Mena",
      subtitle: "Product",
      trailing: Indicator({ variant: "neutral", label: "Offline" }),
    }),
  ]),
);`,
    },
  ],
  props: [
    { name: "variant", type: '"default" | "info" | "success" | "warning" | "error" | "neutral" | "online" | "away" | "offline"', default: '"default"', description: "Semantic color. `online/away/offline` are aliases aligned with Avatar presence." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Dot size." },
    { name: "pulse", type: "boolean | (() => boolean)", description: "Adds a pulsing animation for live/sync states." },
    { name: "label", type: "Child", description: "Visible label next to the dot. When omitted, render as dot-only and provide `aria-label` if needed." },
  ],
};
