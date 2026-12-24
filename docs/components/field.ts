import type { ComponentPage } from "../page.ts";

export const fieldPage: ComponentPage = {
  id: "field",
  title: "Field",
  description:
    "Field combines label + control, with description, error, required and float for inputs, selects, comboboxes and textareas.",
  demos: [
    {
      id: "states",
      label: "States",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Field, Input } from "ignaui";

return div({ class: "flex flex-col gap-4 w-full max-w-80" }, [
  Field({
    label: "Email",
    description: "We don't share your email.",
  }, Input({ type: "email", placeholder: "you@email.com" })),
  Field({
    label: "Name",
    required: true,
  }, Input({ placeholder: "Ada Lovelace" })),
  Field({
    label: "Username",
    error: "That name is already in use.",
  }, Input({ value: "ada" })),
]);`,
    },
    {
      id: "float",
      label: "Floating label",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Field, Input, Textarea } from "ignaui";

return div({ class: "flex flex-col gap-4 w-full max-w-80" }, [
  Field({ label: "Email", float: true }, Input({ type: "email" })),
  Field({ label: "Bio", float: true }, Textarea({ placeholder: "Write something…" })),
]);`,
    },
    {
      id: "validation",
      label: "Error ownership",
      code: `// import { computed, signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Field, Input } from "ignaui";

const password = signal("");
const error = computed(() =>
  password().length === 0 ? null : password().length < 8 ? "At least 8 characters." : null
);

return div({ class: "flex flex-col gap-4 w-full max-w-80" }, [
  p({ class: "demo-desc" },
    "Field owns the error: message, aria-invalid and invalid styling in one place. " +
    "The control stays dumb — no invalid prop needed. Use Input({ invalid }) only for standalone inputs."),
  Field({ label: "Password", error: () => error() },
    Input({ type: "password", value: () => password(), oninput: (e) => password(e.target.value) })),
]);`,
    },
    {
      id: "horizontal",
      label: "Horizontal",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Field, Input } from "ignaui";

return div({ class: "flex flex-col gap-4 w-full max-w-96" }, [
  Field({ label: "Name", orientation: "horizontal" }, Input({ placeholder: "Ada Lovelace" })),
  Field({ label: "Email", orientation: "horizontal" }, Input({ type: "email", placeholder: "you@email.com" })),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "The control the field wraps (Input, Select, Textarea…). Label, id and aria wiring target the control found here; passed positionally.",
  },
  props: [
    { name: "label", type: "Child", description: "Label automatically associated with the control." },
    { name: "description", type: "Child", description: "Helper text below the label (aria-describedby)." },
    { name: "error", type: "Child | (() => Child)", description: "Error message; marks the control as invalid. Accepts a getter for signal-driven validation. When the control is wrapped in a Field, Field({ error }) is the error owner — don't also pass `invalid` to the control." },
    { name: "required", type: "boolean", description: "Adds * to the label and required to the control." },
    { name: "float", type: "boolean", description: "Floating label inside the control. Does not override a user-provided placeholder." },
    { name: "orientation", type: '"vertical" | "horizontal"', default: '"vertical"', description: "Layout of label and control." },
    { name: "id / htmlFor", type: "string", description: "Explicit control id / label association; otherwise generated automatically. `htmlFor` wins when both are given." },
  ],
};
