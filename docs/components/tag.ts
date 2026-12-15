import { Tag } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const variants = ["default", "secondary", "info", "success", "warning", "error", "outline"] as const;

export const tagPage: ComponentPage = {
  id: "tag",
  title: "Tag",
  description: "Small status label.",
  playground: {
    options: [
      { id: "variant", label: "Variant", values: variants.map((v) => ({ value: v })) },
    ],
    render: (v) => Tag({ variant: v.variant as any }, v.variant),
    code: (v) => `Tag({ variant: "${v.variant}" }, "${v.variant}")`,
  },
  examples: [
    {
      title: "States",
      code: `Tag({ variant: "secondary" }, "Pending")
Tag({ variant: "success" }, "Completed")
Tag({ variant: "outline" }, "Archived")
Tag({ variant: "error" }, "Error")`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Tag({ variant: "secondary" }, "Pending"),
        Tag({ variant: "success" }, "Completed"),
        Tag({ variant: "outline" }, "Archived"),
        Tag({ variant: "error" }, "Error"),
      ]),
    },
  ],
  options: [
    { name: "variant", type: '"default" | "secondary" | "info" | "success" | "warning" | "error" | "outline"', default: '"default"', description: "Visual style." },
  ],
};
