import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  { value: "account", label: "Account", content: p("Manage your name, email and preferences.") },
  { value: "password", label: "Password", content: p("Change your password and review sessions.") },
  { value: "invoices", label: "Invoices", content: p("Payment history and downloads.") },
];`;

export const tabsPage: ComponentPage = {
  id: "tabs",
  title: "Tabs",
  description:
    "Tabs with keyboard support (arrow keys, Home/End) and ARIA panel, in default, line, or boxed variant.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Tabs } from "sigproui";

${itemsCode}

return Tabs({ items });`,
    },
    {
      id: "line",
      label: "Line",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Tabs } from "sigproui";

${itemsCode}

return Tabs({ variant: "line", items });`,
    },
    {
      id: "boxed",
      label: "Boxed",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Tabs } from "sigproui";

${itemsCode}

return Tabs({ variant: "boxed", items });`,
    },
    {
      id: "closable",
      label: "Closable tabs",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Tabs } from "sigproui";

const make = () => [
  { value: "inbox", label: "Inbox", content: p("3 unread messages.") },
  { value: "docs", label: "Documents", content: p("Drafts and shared files.") },
  { value: "settings", label: "Settings", content: p("Workspace preferences.") },
];

const tabs = signal(make());

return div({ class: "flex flex-col gap-3" }, [
  Tabs({
    items: tabs,
    closable: true,
    onClose: (v) => tabs(tabs().filter((t) => t.value !== v)),
  }),
  Button({
    variant: "outline",
    size: "sm",
    class: "self-start",
    onclick: () => tabs(make()),
  }, "Reset tabs"),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Tabs } from "sigproui";

${itemsCode}

const active = signal("account");

return div({ class: "flex flex-col gap-2" }, [
  Tabs({ items, value: active, onValueChange: (v) => active(v) }),
  p({ class: "demo-desc" }, () => "active = " + active()),
]);`,
    },
  ],
  props: [
    { name: "items", type: "TabItem[] | (() => TabItem[])", description:
        "Static or reactive list; removed items unmount their trigger and panel.", of: [
          { name: "value", type: "string", description: "Unique value identifying the tab (used by the controlled value)." },
          { name: "label", type: "Child", description: "Trigger content." },
          { name: "content", type: "Child", description: "Panel body, rendered when active." },
          { name: "disabled", type: "boolean", default: "false", description: "Non-selectable tab." },
          { name: "closable", type: "boolean", description: "Show a close button on this tab; defaults to TabsProps.closable." },
        ] },
    { name: "variant", type: '"default" | "line" | "boxed"', default: '"default"', description: "Style of the tab list." },
    { name: "value", type: "string | (() => string)", description: "Controlled or initial active tab." },
    { name: "closable", type: "boolean | (() => boolean)", default: "false", description: "Show a close button on every tab (per-item override available)." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void", description: "Called when the tab changes." },
    { name: "onClose", type: "(value: string) => void", description: "Called when a tab is closed; remove the item from your list." },
  ],
};
