import type { ComponentPage } from "../page.ts";

export const popoverPage: ComponentPage = {
  id: "popover",
  title: "Popover",
  description:
    "Floating panel anchored to the trigger, with close on outside click or Escape.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Input, Label, Popover } from "sigproui";

return Popover(
  {
    trigger: Button({ variant: "outline" }, "Open popover"),
    autoFocus: true,
  },
  div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
    Label({ htmlFor: "pop-name" }, "Name"),
    Input({ id: "pop-name", placeholder: "Ada Lovelace" }),
    p({ class: "demo-desc" }, "Content can be interactive."),
  ]),
);`,
    },
    {
      id: "sides",
      label: "Sides",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Popover } from "sigproui";

const pop = (side) =>
  Popover(
    {
      side,
      trigger: Button({ variant: "outline" }, side),
    },
    p({ class: "demo-desc" }, "Popover on " + side),
  );

return div({ class: "flex flex-wrap items-center gap-2" }, [
  pop("top"),
  pop("bottom"),
  pop("right"),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Popover } from "sigproui";

const open = signal(false);

return div({ class: "flex flex-col gap-2 items-start" }, [
  Popover(
    {
      open,
      onOpenChange: (v) => open(v),
      trigger: Button({ variant: "outline" }, "Toggle popover"),
    },
    p({ class: "demo-desc" }, "Controlled by a signal."),
  ),
  p({ class: "demo-desc" }, () => "open = " + open()),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Panel body rendered inside the floating panel; passed positionally after the props object.",
  },
  props: [
    { name: "trigger", type: "Element", description: "Anchor element (usually a Button)." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state (reactive getter or value)." },
    { name: "autoFocus", type: "boolean", default: "false", description: "Focuses the first interactive element when opened." },
    { name: "toggleOnClick", type: "boolean", default: "true", description: "Toggle the popup on trigger click. Set false for editable input triggers and open/close from the controlled state." },
    { name: "side / align", type: '"top" | "bottom" | "left" | "right" and alignment', description: "Position relative to the trigger." },
    { name: "sideOffset", type: "number", default: "6", description: "Distance from the trigger in px." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the panel opens or closes." },
  ],
};
