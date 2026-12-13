import { Input, Label } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const labelPage: ComponentPage = {
  id: "label",
  title: "Label",
  description: "Label associated with a control via htmlFor.",
  examples: [
    {
      title: "Associated with an input",
      code: `Label({ htmlFor: "label-email" }, "Email")
Input({ id: "label-email", type: "email", placeholder: "you@email.com" })`,
      element: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
        Label({ htmlFor: "label-email" }, "Email"),
        Input({ id: "label-email", type: "email", placeholder: "you@email.com" }),
      ]),
    },
  ],
  options: [
    {
      name: "htmlFor",
      type: "string",
      description: "Id of the associated control.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
