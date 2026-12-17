import { Field, FieldGroup, Input } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const groupProps = (v: Record<string, string>): Record<string, unknown> => {
  const columns = Number(v.columns);
  return columns > 1 ? { columns } : {};
};

const fields = () => [
  Field({ label: "Name" }, Input({ placeholder: "Ada Lovelace" })),
  Field({ label: "Email" }, Input({ type: "email", placeholder: "ada@example.com" })),
  Field({ label: "Role" }, Input({ placeholder: "Engineer" })),
];

export const fieldGroupPage: ComponentPage = {
  id: "field-group",
  title: "FieldGroup",
  description:
    "Layout wrapper for fields: stacks them vertically or lays them out in 1–3 responsive columns.",
  playground: {
    options: [
      {
        id: "columns",
        label: "Columns",
        values: [
          { value: "1", label: "1" },
          { value: "2", label: "2" },
          { value: "3", label: "3" },
        ],
        hint: "Columns collapse to one below 40rem.",
      },
    ],
    render: (v) =>
      div({ class: "w-full max-w-120" }, [
        FieldGroup(groupProps(v), fields()),
      ]),
    code: (v) =>
      `FieldGroup(${propsCode(groupProps(v))},\n  Field({ label: "Name" }, Input()),\n  Field({ label: "Email" }, Input()),\n  Field({ label: "Role" }, Input()),\n)`,
  },
  examples: [
    {
      title: "Two-column section",
      code: `FieldGroup({ columns: 2 },
  Field({ label: "Name", required: true }, Input()),
  Field({ label: "Email", description: "We don't share it." }, Input({ type: "email" })),
  Field({ label: "Role" }, Input()),
)`,
      element: div({ class: "w-full max-w-120" }, [
        FieldGroup(
          { columns: 2 },
          Field({ label: "Name", required: true }, Input()),
          Field(
            { label: "Email", description: "We don't share it." },
            Input({ type: "email" }),
          ),
          Field({ label: "Role" }, Input()),
        ),
      ]),
    },
  ],
  options: [
    {
      name: "columns",
      type: "1 | 2 | 3 | (() => 1 | 2 | 3)",
      default: "1",
      description:
        "Column count; 2 and 3 collapse to one column on narrow screens.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Fields to lay out.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
