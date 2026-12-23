import type { ComponentPage } from "../page.ts";

export const textareaPage: ComponentPage = {
  id: "textarea",
  title: "Textarea",
  description: "Multiline text area with the same states as Input.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Textarea } from "sigproui";

return div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
  Textarea({ size: "sm", placeholder: "Small", rows: 2 }),
  Textarea({ placeholder: "Default", rows: 2 }),
  Textarea({ size: "lg", placeholder: "Large", rows: 2 }),
]);`,
    },
    {
      id: "states",
      label: "States",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Textarea } from "sigproui";

return div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
  Textarea({ placeholder: "Default", rows: 2 }),
  Textarea({ placeholder: "Invalid", invalid: true, rows: 2 }),
  Textarea({ placeholder: "Disabled", disabled: true, rows: 2 }),
  Textarea({ value: "Hello, I'm Ada.", rows: 3 }),
]);`,
    },
  ],
  props: [
    { name: "size", type: '"sm" | "default" | "lg" | (() => ...)', default: "default", description: "Control size. Omit for the default size." },
    { name: "invalid", type: "boolean | (() => boolean)", description: "Marks the field as invalid (style + aria-invalid)." },
    { name: "value", type: "string | (() => string)", description: "Controlled or initial value." },
    { name: "rows, placeholder, disabled…", type: "Native attributes", description: "Any <textarea> attribute is forwarded." },
  ],
};
