import type { ComponentPage } from "../page.ts";

export const checkboxPage: ComponentPage = {
  id: "checkbox",
  title: "Checkbox",
  description:
    "Native checkbox with its own styling; supports controlled, uncontrolled, and indeterminate.",
  demos: [
    {
      id: "states",
      label: "States",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Checkbox } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-6" }, [
  label({ class: "flex items-center gap-2" }, [Checkbox({}), "Unchecked"]),
  label({ class: "flex items-center gap-2" }, [Checkbox({ checked: true }), "Checked"]),
  label({ class: "flex items-center gap-2" }, [Checkbox({ indeterminate: true }), "Indeterminate"]),
  label({ class: "flex items-center gap-2" }, [Checkbox({ disabled: true }), "Disabled"]),
  label({ class: "flex items-center gap-2" }, [Checkbox({ checked: true, disabled: true }), "Checked disabled"]),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Checkbox } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-6" }, [
  label({ class: "flex items-center gap-2" }, [Checkbox({ size: "sm", checked: true }), "Small"]),
  label({ class: "flex items-center gap-2" }, [Checkbox({ checked: true }), "Default"]),
  label({ class: "flex items-center gap-2" }, [Checkbox({ size: "lg", checked: true }), "Large"]),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Checkbox } from "sigproui";

const accepted = signal(false);

return div({ class: "flex flex-col gap-2" }, [
  label({ class: "flex items-center gap-2", style: "cursor:pointer;" }, [
    Checkbox({ checked: accepted, onCheckedChange: (v) => accepted(v) }),
    "I accept the terms",
  ]),
  p({ class: "demo-desc" }, () => "accepted = " + accepted()),
]);`,
    },
    {
      id: "select-all",
      label: "Select all",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Checkbox } from "sigproui";

const options = signal([true, false]);

const all = () => options().every(Boolean);
const some = () => options().some(Boolean);
const indeterminate = () => some() && !all();

return div({ class: "flex flex-col gap-2" }, [
  label({ class: "flex items-center gap-2", style: "cursor:pointer;" }, [
    Checkbox({
      checked: all,
      indeterminate,
      onCheckedChange: (v) => options([v, v]),
    }),
    "Select all",
  ]),
  ...options().map((_, i) =>
    label({ class: "flex items-center gap-2", style: "margin-left:1.5rem; cursor:pointer;" }, [
      Checkbox({
        checked: () => options()[i],
        onCheckedChange: (v) => options(options().map((x, j) => (j === i ? v : x))),
      }),
      "Option " + (i + 1),
    ]),
  ),
]);`,
    },
  ],
  props: [
    { name: "checked", type: "boolean | (() => boolean)", description: "Controlled state (reactive getter) or initial state." },
    { name: "indeterminate", type: "boolean | (() => boolean)", description: "Mixed state (dash instead of a check)." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls the control size." },
  ],
  events: [
    { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called when the state changes." },
  ],
};
