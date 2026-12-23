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
    "Select with search: type to filter (case- and accent-insensitive) and press Enter to choose. Supports multiple selection, creatable values and remote search via onSearch.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Combobox } from "sigproui";

${itemsCode}

return div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
  Combobox({ size: "sm", items, placeholder: "Small" }),
  Combobox({ items, placeholder: "Default" }),
  Combobox({ size: "lg", items, placeholder: "Large" }),
]);`,
    },
    {
      id: "controlled",
      label: "Selected value",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Combobox } from "sigproui";

${itemsCode}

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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Combobox } from "sigproui";

${itemsCode}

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
    {
      id: "accents",
      label: "Accent-insensitive search",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Combobox } from "sigproui";

const people = [
  { value: "1", label: "García, Lola" },
  { value: "2", label: "Núñez, Pedro" },
  { value: "3", label: "Díaz, Carla" },
  { value: "4", label: "Müller, Ana" },
];

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Combobox({ items: people, placeholder: "Type «nunez» without accents…" }),
  p({ class: "demo-desc" }, "Filtering ignores case and accents in both directions."),
]);`,
    },
    {
      id: "remote",
      label: "Remote search (onSearch)",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Combobox } from "sigproui";

const contacts = [
  "Álvaro Rubio", "Bea Nogueira", "Cañete, Lola", "Díaz, Carla",
  "Emilio Vidal", "Fátima Müller", "García, Lola", "Hidalgo, Luis",
].map((label, i) => ({ value: String(i), label }));

const results = signal(contacts);
const loading = signal(false);
let timer;

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Combobox({
    items: results,
    onSearch: (q) => {
      clearTimeout(timer);
      loading(true);
      results([]);
      timer = setTimeout(() => {
        const query = q.toLowerCase();
        results(query ? contacts.filter((p) => p.label.toLowerCase().includes(query)) : contacts);
        loading(false);
      }, 300);
    },
    loading,
    placeholder: "Search…",
  }),
  p({ class: "demo-desc" }, "The component debounces the query; your onSearch owns the data source."),
]);`,
    },
    {
      id: "multiple",
      label: "Multiple selection",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Combobox } from "sigproui";

${itemsCode}

const selected = signal([]);

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Combobox({
    multiple: true,
    items,
    value: selected,
    onValueChange: (v) => selected(v),
    placeholder: "Pick frameworks…",
    searchPlaceholder: "Filter…",
  }),
  p({ class: "demo-desc" }, () => "value = " + JSON.stringify(selected())),
]);`,
    },
  ],
  props: [
    { name: "items", type: "ComboboxItem[] | (() => ComboboxItem[])", description: "One entry per option. Pass a getter/signal to swap the list reactively (remote search).", of: [
        { name: "value", type: "string", description: "Option value reported on selection." },
        { name: "label", type: "string", description: "Option text (also what the filter matches)." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-selectable option." },
      ] },
    { name: "value", type: "string | string[] | null | (() => …)", description: "Controlled selection (getter) or initial value. Array when multiple." },
    { name: "multiple", type: "boolean", default: "false", description: "Toggle options on click without closing the panel; value becomes string[]." },
    { name: "creatable", type: "boolean", description: "Allows creating the typed value." },
    { name: "createLabel", type: "(value: string) => string", description: "Label for the create row (defaults to Crear «value»)." },
    { name: "onSearch", type: "(query: string) => void", description: "Remote search. Debounced (~250 ms); disables local filtering — items is whatever you set." },
    { name: "onQueryChange", type: "(query: string) => void", description: "Called on every keystroke with the raw query (not debounced), while local filtering stays active." },
    { name: "loading", type: "boolean | (() => boolean)", description: "Shows the i18n loading message instead of the empty one while fetching." },
    { name: "placeholder", type: "string", description: "Text when there is no selection." },
    { name: "searchPlaceholder", type: "string", description: "Search input placeholder." },
    { name: "empty", type: "string", description: "Message when there are no matches." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Control size." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables the field." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void · (value: string[]) => void", description: "Called when an option is selected (array in multiple mode)." },
    { name: "onCreate", type: "(value: string) => void", description: "Called when the create row is chosen." },
    { name: "onSearch", type: "(query: string) => void", description: "Debounced query text; \"\" when cleared." },
  ],
};
