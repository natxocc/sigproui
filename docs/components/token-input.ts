import type { ComponentPage } from "../page.ts";

export const tokenInputPage: ComponentPage = {
  id: "token-input",
  title: "TokenInput",
  description:
    "Chips input with free entry, validation, separators and autocomplete. Used for email recipients, attendees, labels and filters.",
  demos: [
    {
      id: "recipients",
      label: "Recipients with suggestions",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { TokenInput } from "sigproui";

const to = signal(["elena@northwind.example"]);
const contacts = [
  { value: "elena@northwind.example", label: "Elena Campos" },
  { value: "lucas@northwind.example", label: "Lucas Ferrer" },
  { value: "sofia@brightlabs.example", label: "Sofía Ruiz" },
];

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:30rem;" }, [
  TokenInput({
    value: to,
    onValueChange: (v) => to(v),
    suggestions: contacts,
    validate: (v) => (v.includes("@") ? true : "Enter a valid email address"),
    placeholder: "name@example.com",
    "aria-label": "To",
  }),
  span({ style: "font-size:.75rem;color:var(--muted-foreground);" }, () => to().length + " recipient(s)"),
]);`,
    },
  ],
  props: [
    { name: "value", type: "string[] | (() => string[])", description: "Selected token values. Getter → controlled, plain array → seed." },
    { name: "onValueChange", type: "(values: string[]) => void", description: "Called whenever chips are added or removed." },
    { name: "suggestions", type: "TokenSuggestion[] | (() => TokenSuggestion[])", description: "Autocomplete options: `{ value, label?, disabled? }`." },
    { name: "validate", type: "(value: string) => boolean | string", description: "Reject invalid tokens. Return `false` or an error message to show inline and mark the field invalid." },
    { name: "creatable", type: "boolean", default: "true", description: "Allow free text values that are not in `suggestions`." },
    { name: "separators", type: "string[]", default: '"," ";" "\\n"', description: "Strings that commit the current text automatically." },
    { name: "onSearch", type: "(query: string) => void", description: "Called with the raw query while typing (for remote suggestions)." },
    { name: "placeholder", type: "string", description: "Input placeholder." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables entry and chip removal." },
    { name: "class", type: "string", description: "Extra classes on the root `.sp-token-input`." },
  ],
};
