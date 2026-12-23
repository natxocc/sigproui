import type { ComponentPage } from "../page.ts";

export const joinPage: ComponentPage = {
  id: "join",
  title: "Join",
  description: "Joins controls/addons into one strip (collapsed borders/radii).",
  demos: [
    {
      id: "buttons",
      label: "Buttons",
      code: `// import { Button, Join } from "sigproui";

return Join(
  Button({ variant: "outline" }, "Left"),
  Button({ variant: "outline" }, "Middle"),
  Button({ variant: "outline" }, "Right"),
);`,
    },
    {
      id: "input",
      label: "Input + button",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Input, Join } from "sigproui";

return div({ class: "w-full max-w-sm" }, [
  Join(
    Input({ placeholder: "Search..." }),
    Button("Go"),
  ),
]);`,
    },
    {
      id: "addons",
      label: "Addons",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Addon, Input, Join, Select, Tag } from "sigproui";

return div({ class: "flex flex-col gap-3 w-full max-w-sm" }, [
  Join(
    Addon("€"),
    Input({ type: "number", placeholder: "0.00" }),
    Addon("EUR"),
  ),
  Join(
    Addon("Status"),
    Select({
      placeholder: "Select...",
      items: [
        { value: "open", label: "Open" },
        { value: "closed", label: "Closed" },
      ],
    }),
  ),
  Join(
    Tag({ variant: "secondary" }, "Tag"),
    Select({
      placeholder: "Select...",
      items: [
        { value: "open", label: "Open" },
        { value: "closed", label: "Closed" },
      ],
    }),
  ),
]);`,
    },
    {
      id: "toggle-single",
      label: "Toggle group (single)",
      code: `// import { signal } from "sigpro";
// import { ToggleGroup } from "sigproui";

const align = signal("left");

return ToggleGroup({
  variant: "outline",
  items: [
    { value: "left", label: "Left" },
    { value: "center", label: "Center" },
    { value: "right", label: "Right" },
  ],
  value: align,
  onValueChange: (v) => align(v),
});`,
    },
    {
      id: "toggle-multiple",
      label: "Toggle group (multiple)",
      code: `// import { signal } from "sigpro";
// import { ToggleGroup } from "sigproui";

const on = signal(["bold"]);

return ToggleGroup({
  multiple: true,
  variant: "outline",
  items: [
    { value: "bold", label: "Bold" },
    { value: "italic", label: "Italic" },
    { value: "underline", label: "Underline" },
  ],
  value: on,
  onValueChange: (v) => on(v),
});`,
    },
  ],
  usage: "Join({ PROPS, EVENTS }, CONTENT) · Addon(CONTENT)",
  content: {
    type: "Child[] (Join) · Child[] (Addon)",
    description: "For Join: controls and addons to join (borders and radii collapse automatically). For Addon: passive text/icon/unit content inside a styled addon box. Passed positionally.",
  },
};
