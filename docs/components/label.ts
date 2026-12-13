import { Input, Label } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const labelPage: ComponentPage = {
  id: "label",
  title: "Label",
  description: "Etiqueta asociada a un control mediante htmlFor.",
  examples: [
    {
      title: "Asociada a un input",
      code: `Label({ htmlFor: "label-email" }, "Email")
Input({ id: "label-email", type: "email", placeholder: "tu@email.com" })`,
      element: div({ class: "demo-field" }, [
        Label({ htmlFor: "label-email" }, "Email"),
        Input({ id: "label-email", type: "email", placeholder: "tu@email.com" }),
      ]),
    },
  ],
  options: [
    {
      name: "htmlFor",
      type: "string",
      description: "Id del control asociado.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
