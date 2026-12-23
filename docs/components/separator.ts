import type { ComponentPage } from "../page.ts";

export const separatorPage: ComponentPage = {
  id: "separator",
  title: "Separator",
  description: "Horizontal or vertical divider with an optional centered label.",
  demos: [
    {
      id: "basic",
      label: "Horizontal",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Separator } from "sigproui";

return div({ class: "flex flex-col gap-4 w-full max-w-96" }, [
  span("Above the divider"),
  Separator(),
  span("Below the divider"),
]);`,
    },
    {
      id: "labeled",
      label: "Labeled",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Separator } from "sigproui";

return div({ class: "flex flex-col gap-4 w-full max-w-96" }, [
  Separator("Today"),
  Separator({}, "Older messages"),
]);`,
    },
    {
      id: "vertical",
      label: "Vertical",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Separator } from "sigproui";

return div({ class: "flex items-center gap-4 h-12" }, [
  span("One"),
  Separator({ orientation: "vertical" }),
  span("Two"),
  Separator({ orientation: "vertical" }),
  span("Three"),
]);`,
    },
    {
      id: "decorative",
      label: "Decorative",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Separator } from "sigproui";

return div({ class: "flex flex-col gap-4 w-full max-w-96" }, [
  span("Hidden from assistive tech"),
  Separator({ decorative: true }),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Optional label rendered between the lines; passed positionally after the props object.",
  },
  props: [
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Divider direction." },
    { name: "decorative", type: "boolean", default: "false", description: "Hides the divider from assistive tech." },
  ],
};
