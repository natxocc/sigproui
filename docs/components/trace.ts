import { signal } from "sigpro";
import { Trace, TraceCollapsible } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const statuses = ["none", "running", "error", "pending"] as const;
const detailOpen = signal(true);

export const tracePage: ComponentPage = {
  id: "trace",
  title: "Trace",
  description:
    "Reasoning lines and tool steps with icon, status, description and expandable detail.",
  playground: {
    options: [
      {
        id: "status",
        label: "Status",
        values: statuses.map((value) => ({
          value,
          label: value === "none" ? "Normal" : value,
        })),
        hint: "running shows shimmer; error renders in red; pending dims.",
      },
    ],
    render: (v) =>
      div({ class: "w-full max-w-104" }, [
        Trace({
          items: [
            {
              icon: "▸",
              title: "Running pnpm build",
              ...(v.status !== "none"
                ? { status: v.status as "running" | "error" | "pending" }
                : {}),
            },
          ],
        }),
      ]),
    code: (v) =>
      `Trace({\n  items: [{\n    icon: "▸",\n    title: "Running pnpm build"${
        v.status !== "none" ? `,\n    status: "${v.status}"` : ""
      },\n  }],\n})`,
  },
  examples: [
    {
      title: "Steps",
      code: `Trace({
  items: [
    { icon: "✓", title: "Explored 4 files", description: "4 files" },
    { icon: "▸", title: "Running pnpm build", status: "running" },
    { icon: "✕", title: "Fetched docs", description: "12s", status: "error" },
    { icon: "…", title: "Queued tests", status: "pending" },
  ],
})`,
      element: div({ class: "w-full max-w-104" }, [
        Trace({
          items: [
            { icon: "✓", title: "Explored 4 files", description: "4 files" },
            { icon: "▸", title: "Running pnpm build", status: "running" },
            { icon: "✕", title: "Fetched docs", description: "12s", status: "error" },
            { icon: "…", title: "Queued tests", status: "pending" },
          ],
        }),
      ]),
    },
    {
      title: "Collapsible detail",
      code: `const detailOpen = signal(true);

Trace({},
  TraceCollapsible({
    open: detailOpen,
    onOpenChange: (v) => detailOpen(v),
    icon: "📄",
    title: "Explored 4 files",
    description: "4 files",
    status: "running",
  }, "src/index.ts, src/components/trace.ts, docs/components/trace.ts"),
)`,
      element: div({ class: "w-full max-w-104" }, [
        Trace(
          {},
          TraceCollapsible(
            {
              open: detailOpen,
              onOpenChange: (v) => detailOpen(v),
              icon: "📄",
              title: "Explored 4 files",
              description: "4 files",
              status: "running",
            },
            "src/index.ts, src/components/trace.ts, docs/components/trace.ts",
          ),
        ),
      ]),
    },
  ],
  options: [
    {
      name: "Trace items",
      type: "TraceItem[]",
      description:
        "Rows with icon, title, optional description and status. Alternatively pass TraceLine children.",
    },
    {
      name: "TraceLine / TraceItem icon, title, description",
      type: "Child",
      description:
        "Decorative icon (hidden from screen readers), truncating title and secondary description.",
    },
    {
      name: "status",
      type: '"running" | "error" | "pending"',
      description:
        "Status of the work reported by the line: running shimmers, error turns red, pending dims.",
    },
    {
      name: "TraceCollapsible",
      type: "{ open?, defaultOpen?, onOpenChange?, icon?, title?, description?, status?, children? }",
      description:
        "Row that expands its children as detail; trigger and content are built automatically.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
