import type { ComponentPage } from "../page.ts";

export const fieldGroupPage: ComponentPage = {
  id: "field-group",
  title: "FieldGroup",
  description:
    "Groups fields: layout columns, and semantic grouping (<fieldset>/<legend>) when `legend` is given.",
  demos: [
    {
      id: "columns",
      label: "Columns",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Field, FieldGroup, Input } from "sigproui";

return div({ class: "flex flex-col gap-6 w-full max-w-120" }, [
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
      id: "legend",
      label: "Semantic grouping (legend)",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Field, FieldGroup, Input } from "sigproui";

return div({ class: "flex flex-col gap-6 w-full max-w-120" }, [
  p({ class: "demo-desc" }, "legend renders a real <fieldset>, grouping the fields semantically:"),
  FieldGroup({ legend: "Shipping address", columns: 2 },
    Field({ label: "Street" }, Input({ placeholder: "Main St. 1" })),
    Field({ label: "City" }, Input({ placeholder: "Madrid" })),
  ),
  FieldGroup({ legend: "Billing address" },
    Field({ label: "Street" }, Input({ placeholder: "Oak Ave. 2" })),
  ),
]);`,
    },
    {
      id: "vertical",
      label: "One column",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Field, FieldGroup, Input } from "sigproui";

return div({ class: "w-full max-w-80" }, [
  FieldGroup(
    Field({ label: "Name" }, Input({ placeholder: "Ada Lovelace" })),
    Field({ label: "Email" }, Input({ placeholder: "ada@example.com" })),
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
    { name: "legend", type: "Child", description: "Semantic group title. Present → renders <fieldset><legend>; absent → plain layout div." },
    { name: "columns", type: "1 | 2 | 3 | (() => 1 | 2 | 3)", default: "1", description:
        "Column count; 2 and 3 collapse to one column on narrow screens." },
  ],
};