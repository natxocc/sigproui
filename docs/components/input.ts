import type { ComponentPage } from "../page.ts";

export const inputPage: ComponentPage = {
  id: "input",
  title: "Input",
  description:
    "Self-styled text field with focus, hover and invalid state.",
  demos: [
    {
      id: "overview",
      label: "Overview",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Input } from "sigproui";

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Input({ size: "sm", placeholder: "Small", icon: span("🔍") }),
  Input({ placeholder: "Default", icon: span("✉️") }),
  Input({ size: "lg", type: "email", placeholder: "Large email" }),
  Input({ invalid: true, placeholder: "Invalid field" }),
  Input({ disabled: true, placeholder: "Disabled", value: "Not editable" }),
  Input({ type: "password", value: "secret", passwordToggle: true }),
]);`,
    },
    {
      id: "types",
      label: "Types & icons",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Input } from "sigproui";

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Input({ type: "text", placeholder: "Text" }),
  Input({ type: "email", placeholder: "you@email.com" }),
  Input({ type: "search", placeholder: "Search…", icon: span("🔍") }),
  Input({ type: "password", value: "hunter2", passwordToggle: true }),
]);`,
    },
    {
      id: "bind",
      label: "Two-way bind",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Input } from "sigproui";

const name = signal("Ada");

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Input({
    bind: name, // sigpro-native two-way binding
    placeholder: "Your name",
  }),
  p({ class: "demo-desc" }, () => "value = " + name()),
]);`,
    },
  ],
  props: [
    { name: "type", type: "string", default: '"text"', description: "Native input type (text, email, password…)." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Height and typography. Omit for the standard size." },
    { name: "invalid", type: "boolean | (() => boolean)", description: "Marks the field as invalid (style + aria-invalid). For inputs wrapped in a Field, prefer Field({ error }) — it owns the error (message + aria-invalid + styling) and passing both would double-write aria-invalid." },
    { name: "icon", type: "Child", description: "Leading icon inside the input." },
    { name: "passwordToggle", type: "boolean", description: "Shows a visibility toggle for password inputs." },
    { name: "value", type: "string | (() => string)", description: "Controlled or initial value." },
    { name: "bind", type: "Signal<string>", description: "Two-way binding to a signal (sigpro-native, forwarded to h())." },
    { name: "placeholder, disabled, id…", type: "Native attributes", description: "Any <input> attribute is forwarded." },
  ],
};
