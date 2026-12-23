import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  { value: "sigpro", label: "SigPro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "vue", label: "Vue", disabled: true },
];`;

export const selectPage: ComponentPage = {
  id: "select",
  title: "Select",
  description:
    "Accessible listbox: arrows, Home/End, Enter/Space and typeahead. Closes with Escape or clicking outside.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Select } from "sigproui";

${itemsCode}

return div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
  Select({ size: "sm", items, placeholder: "Small" }),
  Select({ items, placeholder: "Default" }),
  Select({ size: "lg", items, placeholder: "Large" }),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Select } from "sigproui";

${itemsCode}

const framework = signal(null);

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Select({
    value: framework,
    onValueChange: (v) => framework(v),
    placeholder: "Choose a framework…",
    items,
  }),
  p({ class: "demo-desc" }, () => "value = " + (framework() ?? "none")),
]);`,
    },
    {
      id: "multiple",
      label: "Multiple",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Select } from "sigproui";

${itemsCode}

const values = signal(["sigpro"]);

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Select({
    multiple: true,
    value: values,
    onValueChange: (v) => values(v),
    placeholder: "Choose frameworks…",
    items,
  }),
  p({ class: "demo-desc" }, () => "value = [" + values().join(", ") + "]"),
]);`,
    },
    {
      id: "side",
      label: "Opening side",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Select } from "sigproui";

${itemsCode}

return div({ class: "flex flex-wrap items-center gap-4 p-12" }, [
  Select({ items, placeholder: "Opens bottom", side: "bottom" }),
  Select({ items, placeholder: "Opens top", side: "top" }),
]);`,
    },
    {
      id: "icons",
      label: "Item icons",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Select } from "sigproui";

const dot = (color) => span({ style: \`display:inline-block;width:.7rem;height:.7rem;border-radius:999px;background:\${color};\` });

const calendars = [
  { value: "work", label: "Work", icon: dot("#ef4444") },
  { value: "personal", label: "Personal", icon: dot("#22c55e") },
  { value: "travel", label: "Travel", icon: dot("#3b82f6") },
  { value: "archive", label: "Archive", disabled: true },
];

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Select({ items: calendars, placeholder: "Choose a calendar…" }),
  p({ class: "demo-desc" }, "Each item can carry a leading icon (color dot, Icon, …) rendered before the label."),
]);`,
    },
  ],
  props: [
    { name: "items", type: "SelectItem[]", description: "One entry per option.", of: [
        { name: "value", type: "string", description: "Option value reported on selection." },
        { name: "label", type: "string", description: "Option text (also used for typeahead)." },
        { name: "icon", type: "Child", description: "Optional leading visual (icon, color dot, …) rendered before the label in the dropdown." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-selectable option." },
      ] },
    { name: "value", type: "string | null | (() => …) (single) · string[] | null | (() => …) (multiple)", description: "Controlled selection (reactive getter) or initial selection." },
    { name: "multiple", type: "boolean", default: "false", description: "Allow selecting multiple values (value/onValueChange use string[])." },
    { name: "placeholder", type: "string", description: "Text when there is no selection." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Control size." },
    { name: "side", type: '"top" | "bottom"', default: '"bottom"', description: "Side where the menu opens." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables the select." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void (single) · (value: string[]) => void (multiple)", description: "Called when the selection changes." },
  ],
};
