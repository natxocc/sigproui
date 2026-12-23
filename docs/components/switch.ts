import type { ComponentPage } from "../page.ts";

export const switchPage: ComponentPage = {
  id: "switch",
  title: "Switch",
  description: "Two-state switch with role=\"switch\".",
  demos: [
    {
      id: "states",
      label: "States",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Switch } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-6" }, [
  label({ class: "flex items-center gap-2" }, [Switch({ checked: true }), "Active"]),
  label({ class: "flex items-center gap-2" }, [Switch({}), "Inactive"]),
  label({ class: "flex items-center gap-2" }, [Switch({ disabled: true }), "Disabled"]),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Switch } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-6" }, [
  label({ class: "flex items-center gap-2" }, [Switch({ size: "sm", checked: true }), "Small"]),
  label({ class: "flex items-center gap-2" }, [Switch({ checked: true }), "Default"]),
  label({ class: "flex items-center gap-2" }, [Switch({ size: "lg", checked: true }), "Large"]),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Switch } from "sigproui";

const enabled = signal(true);

return div({ class: "flex flex-col gap-2" }, [
  label({ class: "flex items-center gap-2", style: "cursor:pointer;" }, [
    Switch({ checked: enabled, onCheckedChange: (v) => enabled(v) }),
    "Notifications",
  ]),
  p({ class: "demo-desc" }, () => "enabled = " + enabled()),
]);`,
    },
  ],
  props: [
    { name: "checked", type: "boolean | (() => boolean)", description: "Controlled state (reactive getter) or initial state." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Controls the switch size." },
  ],
  events: [
    { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called when the state changes." },
  ],
};
