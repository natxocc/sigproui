import type { ComponentPage } from "../page.ts";

const itemsCode = `const items = [
  { value: "home", label: "Go to home", group: "Navigation", shortcut: "G H" },
  { value: "docs", label: "Open documentation", group: "Navigation", shortcut: "G D" },
  { value: "profile", label: "Edit profile", group: "Account" },
  { value: "theme", label: "Change theme", group: "Account", shortcut: "⌘T" },
  { value: "logout", label: "Log out", group: "Account", disabled: true },
];`;

export const commandPage: ComponentPage = {
  id: "command",
  title: "Command",
  description:
    "Command palette with search, groups, shortcuts, and keyboard navigation.",
  demos: [
    {
      id: "command",
      label: "Command",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Command, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${itemsCode}

return div({ class: "w-full max-w-104" }, [
  Command({
    items,
    placeholder: "Type a command…",
    onSelect: (value) => toast("Command: " + value),
  }),
]);`,
    },
    {
      id: "dialog",
      label: "CommandDialog",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, CommandDialog, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${itemsCode}

const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open CommandDialog"),
  CommandDialog({
    open,
    onOpenChange: (v) => open(v),
    items,
    placeholder: "Type a command…",
    onSelect: (v) => toast("Executed: " + v),
  }),
]);`,
    },
    {
      id: "create",
      label: "Create row",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Command, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${itemsCode}

return div({ class: "w-full max-w-104" }, [
  Command({
    items,
    placeholder: "Type to filter or create…",
    createLabel: (value) => "Create " + value,
    onCreate: (value) => toast("Created: " + value),
    onSelect: (value) => toast("Command: " + value),
  }),
]);`,
    },
  ],
  usage: "Command({ PROPS, EVENTS }) · CommandDialog({ PROPS, EVENTS })",
  props: [
    { name: "items", type: "CommandItem[] | (() => CommandItem[])", description: "One entry per row; rows sharing a group are headed by it. Pass a getter/signal to swap the list reactively.", of: [
        { name: "value", type: "string", description: "Value reported by onSelect / the command's onValueChange." },
        { name: "label", type: "string", description: "Row text (also what the filter matches)." },
        { name: "group", type: "string", description: "Group heading shown above the row." },
        { name: "icon", type: "Child", description: "Leading icon content." },
        { name: "checked", type: "boolean", default: "false", description: "Shows a check mark on the row (used by Combobox multiple)." },
        { name: "shortcut", type: "string", description: "Right-aligned shortcut hint rendered as a Kbd." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-selectable row." },
        { name: "create", type: "boolean", description: "Marks the synthetic row rendered by the onCreate option." },
        { name: "onSelect", type: "(value: string) => void", description: "Per-row handler; runs before the component-level onSelect." },
      ] },
    { name: "placeholder", type: "string", description: "Search input text." },
    { name: "empty", type: "string | (() => string)", description: "Message when there are no results." },
    { name: "filter", type: "boolean", default: "true", description: "Set false when filtering is done externally (e.g. remote search)." },
    { name: "clearQueryOnSelect", type: "boolean", default: "true", description: "Set false to keep the typed query after selecting a row." },
    { name: "createLabel", type: "(value: string) => string", description: "Label for the create row (defaults to Crear «value»)." },
    { name: "CommandDialog open", type: "boolean | (() => boolean)", description: "Controlled open state for CommandDialog (accepts all Command props)." },
  ],
  events: [
    { name: "onSelect", type: "(value: string) => void", description: "Called when an item is chosen with Enter or click." },
    { name: "onCreate", type: "(value: string) => void", description: "Called when the create row is chosen." },
    { name: "onQueryChange", type: "(query: string) => void", description: "Called with every query change (raw text, before any debounce)." },
    { name: "CommandDialog onOpenChange", type: "(open: boolean) => void", description: "Called when CommandDialog opens or closes; selecting an item closes it." },
  ],
};
