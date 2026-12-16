import { Addon, Button, Input, Join, Select, Tag } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const joinPage: ComponentPage = {
  id: "join",
  title: "Join",
  description: "Joins controls/addons into one strip (collapsed borders/radii).",
  examples: [
    {
      title: "Buttons",
      code: `Join({},
  Button({ variant: "outline" }, "Left"),
  Button({ variant: "outline" }, "Middle"),
  Button({ variant: "outline" }, "Right"),
)`,
      element: Join({},
        Button({ variant: "outline" }, "Left"),
        Button({ variant: "outline" }, "Middle"),
        Button({ variant: "outline" }, "Right"),
      ),
    },
    {
      title: "Input + button",
      code: `Join({},
  Input({ placeholder: "Search..." }),
  Button({}, "Go"),
)`,
      element: div({ class: "max-w-sm" }, [
        Join({},
          Input({ placeholder: "Search..." }),
          Button({}, "Go"),
        ),
      ]),
    },
    {
      title: "Addon + input + addon",
      code: `Join({},
  Addon({}, "€"),
  Input({ type: "number", placeholder: "0.00" }),
  Addon({}, "EUR"),
)`,
      element: div({ class: "max-w-sm" }, [
        Join({},
          Addon({}, "€"),
          Input({ type: "number", placeholder: "0.00" }),
          Addon({}, "EUR"),
        ),
      ]),
    },
    {
      title: "Addon + select",
      code: `Join({},
  Addon({}, "Estado"),
  Select({
    placeholder: "Select...",
    items: [
      { value: "open", label: "Open" },
      { value: "closed", label: "Closed" },
    ],
  }),
)`,
      element: div({ class: "max-w-sm" }, [
        Join({},
          Addon({}, "Estado"),
          Select({
            placeholder: "Select...",
            items: [
              { value: "open", label: "Open" },
              { value: "closed", label: "Closed" },
            ],
          }),
        ),
      ]),
    },
    {
      title: "Tag + select",
      code: `Join({},
  Tag({ variant: "secondary" }, "Estado"),
  Select({
    placeholder: "Select...",
    items: [
      { value: "open", label: "Open" },
      { value: "closed", label: "Closed" },
    ],
  }),
)`,
      element: div({ class: "max-w-sm" }, [
        Join({},
          Tag({ variant: "secondary" }, "Estado"),
          Select({
            placeholder: "Select...",
            items: [
              { value: "open", label: "Open" },
              { value: "closed", label: "Closed" },
            ],
          }),
        ),
      ]),
    },
  ],
  options: [
    { name: "Join children", type: "Child[]", description: "Controls/addons to join. Borders and radii are collapsed automatically." },
    { name: "Addon children", type: "Child[]", description: "Passive text/icon/unit content inside a styled addon box." },
    { name: "class", type: "string | (() => string)", description: "Extra classes for Join/Addon." },
  ],
};
