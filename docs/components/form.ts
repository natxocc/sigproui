import { signal } from "sigpro";
import {
  Button,
  Combobox,
  Field,
  FieldGroup,
  Form,
  Input,
  Select,
  Textarea,
} from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const name = signal("Ada Lovelace");
const email = signal("ada@math.dev");
const department = signal<string | null>("engineering");
const framework = signal<string | null>("sigpro");
const bio = signal("");

export const formPage: ComponentPage = {
  id: "form",
  title: "Form",
  description:
    "Form groups fields and actions. Combine it with FieldGroup for responsive columns.",
  examples: [
    {
      title: "Profile form",
      code: `Form({
  title: "Profile",
  description: "This information appears on your invoice.",
  actions: [
    Button({ type: "reset", variant: "outline" }, "Cancel"),
    Button({ type: "submit" }, "Save"),
  ],
  onsubmit: (e) => e.preventDefault(),
},
  FieldGroup({ columns: 2 },
    Field({ label: "Name", required: true }, Input({ value: name })),
    Field({ label: "Email" }, Input({ type: "email", value: email })),
  ),
  Field({ label: "Bio", float: true }, Textarea({ value: bio })),
)`,
      element: Form(
        {
          title: "Profile",
          description: "This information appears on your invoice.",
          actions: [
            Button({ type: "reset", variant: "outline" }, "Cancel"),
            Button({ type: "submit" }, "Save"),
          ],
          onsubmit: (e: Event) => e.preventDefault(),
        },
        FieldGroup(
          { columns: 2 },
          Field(
            { label: "Name", required: true },
            Input({
              value: name,
              oninput: (e: Event) => name((e.target as HTMLInputElement).value),
            }),
          ),
          Field(
            { label: "Email", description: "We don't share your email." },
            Input({
              type: "email",
              value: email,
              oninput: (e: Event) => email((e.target as HTMLInputElement).value),
            }),
          ),
          Field(
            { label: "Department" },
            Select({
              value: department,
              onValueChange: (v) => department(v as string),
              items: [
                { value: "engineering", label: "Engineering" },
                { value: "design", label: "Design" },
                { value: "product", label: "Product" },
              ],
            }),
          ),
          Field(
            { label: "Framework", float: true },
            Combobox({
              value: framework,
              onValueChange: (v) => framework(v),
              creatable: true,
              items: [
                { value: "sigpro", label: "SigPro" },
                { value: "react", label: "React" },
                { value: "svelte", label: "Svelte" },
              ],
            }),
          ),
        ),
        Field(
          { label: "Bio", float: true },
          Textarea({
            value: bio,
            oninput: (e: Event) => bio((e.target as HTMLTextAreaElement).value),
          }),
        ),
      ),
    },
  ],
  options: [
    {
      name: "title / description",
      type: "Child",
      description: "Form header.",
    },
    {
      name: "actions",
      type: "Child | Child[]",
      description: "Action buttons at the bottom.",
    },
    {
      name: "onsubmit / onreset",
      type: "Event handlers",
      description: "Native <form> listeners.",
    },
    {
      name: "FieldGroup columns",
      type: "number",
      description: "Responsive columns for the field group.",
    },
  ],
};
