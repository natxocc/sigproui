import type { ComponentPage } from "../page.ts";

export const markerPage: ComponentPage = {
  id: "marker",
  title: "Marker",
  description: "Inline notes and bordered rows.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Marker } from "sigproui";

return div({ class: "flex flex-col gap-4 w-full max-w-104" }, [
  Marker("Default marker"),
  Marker({ variant: "border" }, "Border marker"),
]);`,
    },
    {
      id: "status",
      label: "Icon & status",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Marker, Spinner } from "sigproui";

return div({ class: "flex flex-col gap-4 w-full max-w-120" }, [
  Marker({ icon: "✓" }, "Explored 4 files"),
  Marker({ role: "status", icon: Spinner({ size: "sm" }) }, "Compacting conversation"),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Note text rendered after the optional icon; passed positionally after the props object.",
  },
  props: [
    { name: "variant", type: '"default" | "border"', default: '"default"', description: "Inline note or row with a bottom border." },
    { name: "icon", type: "Child", description: "Decorative icon shown before the content." },
  ],
};
