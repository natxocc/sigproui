import type { ComponentPage } from "../page.ts";

export const markerPage: ComponentPage = {
  id: "marker",
  title: "Marker",
  description:
    "Inline notes, bordered rows, and horizontal or vertical separators.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `return div({ class: "flex flex-col gap-4 w-full max-w-104" }, [
  Marker("Default marker"),
  Marker({ variant: "border" }, "Border marker"),
  Marker({ variant: "separator" }, "Separator"),
]);`,
    },
    {
      id: "status",
      label: "Icon & status",
      code: `return div({ class: "flex flex-col gap-4 w-full max-w-120" }, [
  Marker({ icon: "✓" }, "Explored 4 files"),
  Marker({ role: "status", icon: Spinner({ size: "sm" }) }, "Compacting conversation"),
]);`,
    },
    {
      id: "separators",
      label: "Separators",
      code: `return div({ class: "flex flex-col gap-4 w-full max-w-96" }, [
  Marker({ variant: "separator" }, "Today"),
  div({ class: "w-full" }, [
    Marker({ variant: "separator", decorative: true }),
  ]),
  div({ class: "flex items-center gap-4 h-12" }, [
    span("One"),
    Marker({ variant: "separator", orientation: "vertical" }),
    span("Two"),
    Marker({ variant: "separator", orientation: "vertical" }),
    span("Three"),
  ]),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Note text or separator label rendered after the optional icon; passed positionally after the props object.",
  },
  props: [
    { name: "variant", type: '"default" | "border" | "separator"', default: '"default"', description: "Note, row with bottom border, or separator." },
    { name: "icon", type: "Child", description: "Decorative icon shown before the content." },
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Separator orientation." },
    { name: "decorative", type: "boolean", default: "false", description: "Hides the separator from assistive tech." },
  ],
};
