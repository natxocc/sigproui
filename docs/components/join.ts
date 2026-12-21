import type { ComponentPage } from "../page.ts";

export const joinPage: ComponentPage = {
  id: "join",
  title: "Join",
  description: "Joins controls/addons into one strip (collapsed borders/radii).",
  demos: [
    {
      id: "buttons",
      label: "Buttons",
      code: `return Join(
  Button({ variant: "outline" }, "Left"),
  Button({ variant: "outline" }, "Middle"),
  Button({ variant: "outline" }, "Right"),
);`,
    },
    {
      id: "input",
      label: "Input + button",
      code: `return div({ class: "w-full max-w-sm" }, [
  Join(
    Input({ placeholder: "Search..." }),
    Button("Go"),
  ),
]);`,
    },
    {
      id: "addons",
      label: "Addons",
      code: `return div({ class: "flex flex-col gap-3 w-full max-w-sm" }, [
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
      code: `const align = signal("left");

return Join({ role: "group" },
  Toggle({
    pressed: () => align() === "left",
    onPressedChange: () => align(align() === "left" ? null : "left"),
  }, "Left"),
  Toggle({
    pressed: () => align() === "center",
    onPressedChange: () => align(align() === "center" ? null : "center"),
  }, "Center"),
  Toggle({
    pressed: () => align() === "right",
    onPressedChange: () => align(align() === "right" ? null : "right"),
  }, "Right"),
);`,
    },
    {
      id: "toggle-multiple",
      label: "Toggle group (multiple)",
      code: `const on = signal(["bold"]);

const toggle = (v) =>
  on(on().includes(v) ? on().filter((x) => x !== v) : [...on(), v]);

return Join({ role: "group" },
  Toggle({ pressed: () => on().includes("bold"), onPressedChange: () => toggle("bold") }, "Bold"),
  Toggle({ pressed: () => on().includes("italic"), onPressedChange: () => toggle("italic") }, "Italic"),
  Toggle({ pressed: () => on().includes("underline"), onPressedChange: () => toggle("underline") }, "Underline"),
);`,
    },
  ],
  usage: "Join({ PROPS, EVENTS }, CONTENT) · Addon(CONTENT)",
  content: {
    type: "Child[] (Join) · Child[] (Addon)",
    description: "For Join: controls and addons to join (borders and radii collapse automatically). For Addon: passive text/icon/unit content inside a styled addon box. Passed positionally.",
  },
};
