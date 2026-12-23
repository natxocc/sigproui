import type { ComponentPage } from "../page.ts";

export const tagPage: ComponentPage = {
  id: "tag",
  title: "Tag",
  description: "Small status label.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Tag } from "sigproui";

const variants = ["default", "secondary", "info", "success", "warning", "error", "outline"];

return div({ class: "flex flex-wrap items-center gap-2" },
  variants.map((variant) => Tag({ variant }, variant)),
);`,
    },
    {
      id: "states",
      label: "States",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Tag } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Tag({ variant: "secondary" }, "Pending"),
  Tag({ variant: "success" }, "Completed"),
  Tag({ variant: "outline" }, "Archived"),
  Tag({ variant: "error" }, "Error"),
]);`,
    },
  ],
  content: {
    type: "Child",
    description: "Label shown inside the tag; passed positionally.",
  },
  props: [
    { name: "variant", type: '"default" | "secondary" | "info" | "success" | "warning" | "error" | "outline"', default: '"default"', description: "Visual style." },
  ],
};
