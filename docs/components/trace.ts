import { Trace, TraceIcon, TraceLine, TraceTitle } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const statuses = ["none", "running", "error", "pending"] as const;

const traceProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.status !== "none" ? { status: v.status } : {}),
});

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
        Trace(
          {},
          TraceLine(
            traceProps(v),
            TraceIcon({}, "▸"),
            TraceTitle({}, "Running pnpm build"),
          ),
        ),
      ]),
    code: (v) =>
      `Trace({},\n  TraceLine(${propsCode(traceProps(v))},\n    TraceIcon({}, "▸"),\n    TraceTitle({}, "Running pnpm build")))`,
  },
  options: [
    {
      name: "TraceLine status",
      type: '"running" | "error" | "pending"',
      description: "Status of the work reported by the line.",
    },
    {
      name: "TraceIcon",
      type: "slot",
      description: "Decorative icon, hidden from screen readers.",
    },
    {
      name: "TraceTitle",
      type: "slot",
      description: "Accessible name; truncates and shimmers while running.",
    },
    {
      name: "TraceDescription",
      type: "slot",
      description: "Secondary text (duration, counters…).",
    },
    {
      name: "TraceCollapsible",
      type: "{ open?, defaultOpen?, onOpenChange? }",
      description: "Row that expands detail with TraceCollapsibleTrigger and Content.",
    },
  ],
};
