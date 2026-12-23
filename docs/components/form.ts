import type { ComponentPage } from "../page.ts";

export const formPage: ComponentPage = {
  id: "form",
  title: "Form",
  description:
    "Form groups fields and actions. Combine it with FieldGroup for responsive columns.",
  demos: [
    {
      id: "profile",
      label: "Profile form",
      code: `// import { signal } from "sigpro";
// import {
//   Button,
//   Combobox,
//   Field,
//   FieldGroup,
//   Form,
//   Input,
//   Select,
//   Textarea,
// } from "sigproui";

const name = signal("Ada Lovelace");
const email = signal("ada@math.dev");
const department = signal("engineering");
const framework = signal("sigpro");
const bio = signal("");

return Form({
  title: "Profile",
  description: "This information appears on your invoice.",
  actions: [
    Button({ type: "reset", variant: "outline" }, "Cancel"),
    Button({ type: "submit" }, "Save"),
  ],
  onsubmit: (e) => e.preventDefault(),
},
  FieldGroup({ columns: 2 },
    Field({ label: "Name", required: true }, Input({
      bind: name, // sigpro-native two-way binding
    })),
    Field({ label: "Email", description: "We don't share your email." }, Input({
      type: "email",
      bind: email, // sigpro-native two-way binding
    })),
    Field({ label: "Department" }, Select({
      value: department,
      onValueChange: (v) => department(v),
      items: [
        { value: "engineering", label: "Engineering" },
        { value: "design", label: "Design" },
        { value: "product", label: "Product" },
      ],
    })),
    Field({ label: "Framework", float: true }, Combobox({
      value: framework,
      onValueChange: (v) => framework(v),
      creatable: true,
      items: [
        { value: "sigpro", label: "SigPro" },
        { value: "react", label: "React" },
        { value: "svelte", label: "Svelte" },
      ],
    })),
  ),
  Field({ label: "Bio", float: true }, Textarea({
    bind: bio, // sigpro-native two-way binding
  })),
);`,
    },
    {
      id: "compact",
      label: "Compact form",
      code: `// import { Button, Field, Form, Input } from "sigproui";

return Form({
  title: "Sign in",
  description: "Use your email and password.",
  actions: Button({ type: "submit" }, "Sign in"),
  onsubmit: (e) => e.preventDefault(),
},
  Field({ label: "Email", required: true }, Input({ type: "email", placeholder: "you@email.com" })),
  Field({ label: "Password", required: true }, Input({ type: "password", passwordToggle: true })),
);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Form body (fields and controls) rendered below the header and above the actions; passed positionally.",
  },
  props: [
    { name: "title / description", type: "Child", description: "Form header." },
    { name: "actions", type: "Child | Child[]", description: "Action buttons at the bottom." },
  ],
  events: [
    { name: "onsubmit", type: "(event: SubmitEvent) => void", description: "Native <form> submit listener, forwarded via ...rest." },
    { name: "onreset", type: "(event: Event) => void", description: "Native <form> reset listener, forwarded via ...rest." },
  ],
};
