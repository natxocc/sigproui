import type { ComponentPage } from "../page.ts";

export const fieldGroupPage: ComponentPage = {
  id: "field-group",
  title: "FieldGroup",
  description:
    "Layout wrapper for fields: stacks them vertically or lays them out in 1–3 responsive columns.",
  demos: [
    {
      id: "columns",
      label: "Columns",
      code: `return div({ class: "flex flex-col gap-6 w-full max-w-120" }, [
  p({ class: "demo-desc" }, "2 columns"),
  FieldGroup({ columns: 2 },
    Field({ label: "Name", required: true }, Input({ placeholder: "Ada Lovelace" })),
    Field({ label: "Email", description: "We don't share it." }, Input({ type: "email", placeholder: "ada@example.com" })),
    Field({ label: "Role" }, Input({ placeholder: "Engineer" })),
  ),
  p({ class: "demo-desc" }, "3 columns"),
  FieldGroup({ columns: 3 },
    Field({ label: "First name" }, Input()),
    Field({ label: "Last name" }, Input()),
    Field({ label: "Role" }, Input()),
  ),
]);`,
    },
    {
      id: "vertical",
      label: "One column",
      code: `return div({ class: "w-full max-w-80" }, [
  FieldGroup(
    Field({ label: "Name" }, Input({ placeholder: "Ada Lovelace" })),
    Field({ label: "Email" }, Input({ type: "email", placeholder: "ada@example.com" })),
    Field({ label: "Role" }, Input({ placeholder: "Engineer" })),
  ),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Fields to lay out in the configured columns; passed positionally.",
  },
  props: [
    { name: "columns", type: "1 | 2 | 3 | (() => 1 | 2 | 3)", default: "1", description:
        "Column count; 2 and 3 collapse to one column on narrow screens." },
  ],
};
