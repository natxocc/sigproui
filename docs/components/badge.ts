import { Avatar, Badge, Button } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";
import { h } from "sigpro";

const Bell = () =>
  h("svg", { viewBox: "0 0 24 24", width: "18", height: "18", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, [
    h("path", { d: "M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" }),
    h("path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0" }),
  ]);

export const badgePage: ComponentPage = {
  id: "badge",
  title: "Badge",
  description: "Indicator attached to another element (count or dot).",
  playground: {
    options: [
      { id: "variant", label: "Variant", values: [{ value: "error" }, { value: "success" }, { value: "info" }, { value: "warning" }, { value: "default" }, { value: "secondary" }] },
      { id: "mode", label: "Mode", values: [{ value: "count", label: "count" }, { value: "dot", label: "dot" }] },
      { id: "content", label: "Content", values: [{ value: "1" }, { value: "5" }, { value: "23" }, { value: "120" }] },
      { id: "position", label: "Position", values: [{ value: "top-right" }, { value: "top-left" }, { value: "bottom-right" }, { value: "bottom-left" }] },
    ],
    render: (v) => {
      const n = Number(v.content);
      const common = { dot: v.mode === "dot", variant: v.variant as any, position: v.position as any };
      const content = v.mode === "dot" ? undefined : n;
      return div({ class: "flex items-center gap-8 p-4" }, [
        Badge({ ...common, content }, Button({ variant: "ghost", size: "icon", "aria-label": "Notifications" }, Bell())),
        Badge({ ...common, content }, Button({ variant: "outline", size: "icon", "aria-label": "Notifications" }, Bell())),
        Badge({ ...common, content }, Avatar({ fallback: "NC" })),
        Badge({ ...common, content, max: 99 }, Button({ variant: "outline" }, "Inbox")),
      ]);
    },
    code: (v) => `Badge({ ${v.mode === "dot" ? "dot: true" : `content: ${v.content}`}, variant: "${v.variant}", position: "${v.position}" }, Button({ variant: "ghost", size: "icon" }, BellIcon()))`,
  },
  examples: [],
  options: [
    { name: "content", type: "number | string | Child | (() => Child)", description: "Count/text to show." },
    { name: "dot", type: "boolean", default: "false", description: "Show a small dot instead of content." },
    { name: "max", type: "number", default: "99", description: "Caps numeric content (e.g. 99+)." },
    { name: "showZero", type: "boolean", default: "false", description: "Show when numeric content is 0." },
    { name: "variant", type: '"default" | "secondary" | "info" | "success" | "warning" | "error"', default: '"error"', description: "Indicator color." },
    { name: "position", type: '"top-right" | "top-left" | "bottom-right" | "bottom-left"', default: '"top-right"', description: "Corner position." },
  ],
};
