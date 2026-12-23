import type { ComponentPage } from "../page.ts";

export const dialogPage: ComponentPage = {
  id: "dialog",
  title: "Dialog",
  description:
    "Centered modal: focus trap, scroll lock, Escape and clicking outside to close.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Dialog } from "sigproui";

const open = signal(false);

return div([
  Button({ onclick: () => open(true) }, "Open dialog"),
  Dialog(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Save changes?",
      description: "This action will update your profile.",
      footer: [
        Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
        Button({ onclick: () => open(false) }, "Save"),
      ],
    },
    p("Dialog content…"),
  ),
]);`,
    },
    {
      id: "nested",
      label: "Nested popups",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Combobox, DatePicker, Dialog, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
const open = signal(false);
const fruit = signal(null);
const date = signal(null);

return div([
  Button({ onclick: () => open(true) }, "Open dialog"),
  Dialog(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Save changes?",
      description: "This action will update your profile.",
      footer: [
        Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
        Button({ onclick: () => open(false) }, "Save"),
      ],
    },
    div({ class: "flex flex-col gap-3 items-start" }, [
      p("Popup layers stay above the dialog."),
      Combobox({
        value: fruit,
        onValueChange: (v) => fruit(v),
        placeholder: "Select fruit",
        items: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "orange", label: "Orange" },
        ],
      }),
      DatePicker({
        value: date,
        onValueChange: (v) => date(v),
        placeholder: "Pick a date",
      }),
      Button({
        variant: "secondary",
        onclick: () => toast({ title: "Toast from dialog", description: "The popup layers should stay above the dialog." }),
      }, "Show toast"),
    ]),
  ),
]);`,
    },
    {
      id: "width",
      label: "Full width & fullscreen",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Dialog } from "sigproui";

const wide = signal(false);
const full = signal(false);

return div({ class: "flex flex-wrap gap-2" }, [
  Button({ variant: "outline", onclick: () => wide(true) }, "Full width"),
  Button({ variant: "outline", onclick: () => full(true) }, "Fullscreen"),
  Dialog(
    {
      open: wide,
      onOpenChange: (v) => wide(v),
      fullwidth: true,
      title: "Full width",
      description: "Stretches to the viewport width, keeping margins.",
      footer: Button({ variant: "outline", onclick: () => wide(false) }, "Close"),
    },
    p("Wide content."),
  ),
  Dialog(
    {
      open: full,
      onOpenChange: (v) => full(v),
      fullscreen: true,
      title: "Fullscreen",
      description: "Takes over the whole screen.",
      footer: Button({ onclick: () => full(false) }, "Close"),
    },
    p("Fullscreen content."),
  ),
]);`,
    },
    {
      id: "blocking",
      label: "Non-dismissible",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Dialog } from "sigproui";

const open = signal(false);

return div([
  Button({ onclick: () => open(true) }, "Open dialog"),
  Dialog(
    {
      open,
      onOpenChange: (v) => open(v),
      dismissible: false,
      showClose: false,
      title: "Action required",
      description: "Escape and backdrop clicks are disabled.",
      footer: Button({ onclick: () => open(false) }, "Understood"),
    },
    p("Use the footer button to close."),
  ),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Dialog body rendered between the header and footer; passed positionally after the props object.",
  },
  props: [
    { name: "open", type: "boolean | (() => boolean)", description: "Open state, usually a signal." },
    { name: "title / description", type: "Child", description: "Accessible dialog header (aria-labelledby/describedby)." },
    { name: "footer", type: "Child", description: "Dialog actions." },
    { name: "dismissible", type: "boolean", default: "true", description: "Close with Escape or clicking the backdrop." },
    { name: "showClose", type: "boolean", default: "true", description: "Shows the X in the corner." },
    { name: "fullwidth", type: "boolean", default: "false", description: "Stretches the panel to the viewport width, keeping margins." },
    { name: "fullscreen", type: "boolean", default: "false", description: "Takes over the whole screen (no margins, border or radius)." },
    { name: "closeLabel", type: "string", description: "Accessible label for the close button." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when closing or opening." },
  ],
};
