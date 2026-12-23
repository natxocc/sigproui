import type { ComponentPage } from "../page.ts";

export const labelPage: ComponentPage = {
  id: "label",
  title: "Label",
  description: "Label associated with a control via htmlFor.",
  demos: [
    {
      id: "basic",
      label: "With input",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Input, Label } from "sigproui";

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Label({ htmlFor: "label-email" }, "Email"),
  Input({ id: "label-email", type: "email", placeholder: "you@email.com" }),
]);`,
    },
    {
      id: "for-alias",
      label: "Using for",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Input, Label } from "sigproui";

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Label({ for: "label-name" }, "Name"),
  Input({ id: "label-name", placeholder: "Ada Lovelace" }),
]);`,
    },
  ],
  content: {
    type: "Child",
    description: "Text rendered inside the <label>; passed positionally.",
  },
  props: [
    { name: "htmlFor / for", type: "string", description: "Id of the associated control." },
  ],
};
