import type { ComponentPage } from "../page.ts";

export const togglePage: ComponentPage = {
  id: "toggle",
  title: "Toggle",
  description: "Two-state button (aria-pressed).",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Toggle } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-3" }, [
  Toggle({}, "★ Default"),
  Toggle({ variant: "outline" }, "★ Outline"),
  Toggle({ checked: true }, "★ Checked"),
  Toggle({ disabled: true }, "★ Disabled"),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Toggle } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-3" }, [
  Toggle({ size: "sm", checked: true }, "★ Small"),
  Toggle({ checked: true }, "★ Default"),
  Toggle({ size: "lg", checked: true }, "★ Large"),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Toggle } from "sigproui";

const favorite = signal(false);

return div({ class: "flex flex-col gap-2 items-start" }, [
  Toggle({
    checked: favorite,
    onCheckedChange: (v) => favorite(v),
  }, "★ Favorite"),
  p({ class: "demo-desc" }, () => "checked = " + favorite()),
]);`,
    },
  ],
  content: {
    type: "Child",
    description: "Label or icon rendered inside the toggle button; passed positionally.",
  },
  props: [
    { name: "checked", type: "boolean | (() => boolean)", description: "Controlled (reactive getter) or initial state." },
    { name: "variant", type: '"default" | "outline"', default: '"default"', description: "Visual style." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Button size." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
  ],
  events: [
    { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called when the state changes." },
  ],
};
