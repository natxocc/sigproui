import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  { value: "sigpro", label: "SigPro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "vue", label: "Vue (disabled)", disabled: true },
];`;

export const comboboxPage: ComponentPage = {
  id: "combobox",
  title: "Combobox",
  description:
    "Select with search: type to filter and press Enter to choose. With creatable you can add a value that is not in the list.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `${itemsCode}

return div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
  Combobox({ size: "sm", items, placeholder: "Small" }),
  Combobox({ items, placeholder: "Default" }),
  Combobox({ size: "lg", items, placeholder: "Large" }),
]);`,
    },
    {
      id: "controlled",
      label: "Selected value",
      code: `${itemsCode}

const framework = signal(null);

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Combobox({
    items,
    value: framework,
    onValueChange: (v) => framework(v),
    placeholder: "Choose a framework…",
  }),
  p({ class: "demo-desc" }, () => "value = " + (framework() ?? "none")),
]);`,
    },
    {
      id: "creatable",
      label: "Creatable",
      code: `${itemsCode}

const framework = signal(null);

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Combobox({
    items,
    value: framework,
    onValueChange: (v) => framework(v),
    creatable: true,
    createLabel: (value) => "Create " + value,
    placeholder: "Type to create…",
  }),
  p({ class: "demo-desc" }, () => "value = " + (framework() ?? "none")),
]);`,
    },
  ],
  props: [
    { name: "items", type: "ComboboxItem[]", description: "One entry per option.", of: [
        { name: "value", type: "string", description: "Option value reported on selection." },
        { name: "label", type: "string", description: "Option text (also what the filter matches)." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-selectable option." },
      ] },
    { name: "value", type: "string | null | (() => …)", description: "Controlled selection (getter) or initial selection." },
    { name: "creatable", type: "boolean", description: "Allows creating the typed value." },
    { name: "createLabel", type: "(value: string) => string", description: "Label for the create row (defaults to Crear «value»)." },
    { name: "placeholder", type: "string", description: "Text when there is no selection." },
    { name: "searchPlaceholder", type: "string", description: "Search input placeholder." },
    { name: "empty", type: "string", description: "Message when there are no matches." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Control size." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables the field." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void", description: "Called when an option is selected." },
    { name: "onCreate", type: "(value: string) => void", description: "Called when the create row is chosen." },
  ],
};
