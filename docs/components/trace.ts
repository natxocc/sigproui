import type { ComponentPage } from "../page.ts";

export const tracePage: ComponentPage = {
  id: "trace",
  title: "Trace",
  description:
    "Reasoning lines and tool steps with icon, status, description and expandable detail.",
  demos: [
    {
      id: "steps",
      label: "Steps",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Trace } from "sigproui";

return div({ class: "w-full max-w-104" }, [
  Trace({
    items: [
      { icon: "✓", title: "Explored 4 files", description: "4 files" },
      { icon: "▸", title: "Running pnpm build", status: "running" },
      { icon: "✕", title: "Fetched docs", description: "12s", status: "error" },
      { icon: "…", title: "Queued tests", status: "pending" },
    ],
  }),
]);`,
    },
    {
      id: "statuses",
      label: "Statuses",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Trace } from "sigproui";

return div({ class: "w-full max-w-104" }, [
  Trace({
    items: [
      { icon: "•", title: "Normal", description: "No status" },
      { icon: "▸", title: "Running", status: "running" },
      { icon: "✕", title: "Error", status: "error" },
      { icon: "…", title: "Pending", status: "pending" },
    ],
  }),
]);`,
    },
    {
      id: "collapsible",
      label: "Collapsible detail",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Trace, TraceCollapsible } from "sigproui";

const detailOpen = signal(true);

return div({ class: "w-full max-w-104" }, [
  Trace({},
    TraceCollapsible({
      open: detailOpen,
      onOpenChange: (v) => detailOpen(v),
      icon: "📄",
      title: "Explored 4 files",
      description: "4 files",
      status: "running",
    }, "src/index.ts, src/components/trace.ts, docs/components/trace.ts"),
  ),
]);`,
    },
  ],
  usage: "Trace({ PROPS, EVENTS }, CONTENT) · TraceCollapsible({ PROPS, EVENTS }, CONTENT)",
  content: {
    type: "Child | Child[]",
    description: "For Trace: custom rows rendered after items (e.g. TraceCollapsible). For TraceCollapsible: expandable detail content. Passed positionally after the props object.",
  },
  props: [
    { name: "items", type: "TraceItem[]", description: "One entry per trace line.", of: [
        { name: "icon", type: "Child", description: "Leading marker content; defaults to a status dot." },
        { name: "title", type: "Child", description: "Main line text." },
        { name: "description", type: "Child", description: "Secondary, quieter line under the title." },
        { name: "status", type: '"running" | "error" | "pending"', description: "Drives the marker's color and pulse." },
      ] },
    { name: "icon / title / description", type: "Child", description:
        "TraceItem fields: decorative icon, truncating title, and secondary text (durations, counts…)." },
    { name: "status", type: '"running" | "error" | "pending" | (() => …)', description:
        "Item status: running shimmers, error turns red, pending dims." },
    { name: "TraceCollapsible", type: "{ open?, defaultOpen?, icon?, title?, description?, status?, content? }", description:
        "Row that expands its content as detail; trigger and body are built automatically." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description:
        "TraceCollapsible callback when the row opens or closes." },
  ],
};
