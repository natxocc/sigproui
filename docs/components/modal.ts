import type { ComponentPage } from "../page.ts";

export const modalPage: ComponentPage = {
  id: "modal",
  title: "Modal",
  description:
    "Blocking confirmation modal: no close button and Escape/backdrop dismiss disabled.",
  demos: [
    {
      id: "confirm",
      label: "Confirm deletion",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Modal } from "sigproui";

const open = signal(false);

return div([
  Button({ variant: "error", onclick: () => open(true) }, "Delete project"),
  Modal({
    open,
    onOpenChange: (v) => open(v),
    title: "Delete project?",
    description: "This action cannot be undone.",
    footer: [
      Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
      Button({ variant: "error", onclick: () => open(false) }, "Delete"),
    ],
  }),
]);`,
    },
    {
      id: "fullwidth",
      label: "Full width",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Modal } from "sigproui";

const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open full width modal"),
  Modal({
    open,
    onOpenChange: (v) => open(v),
    fullwidth: true,
    title: "Full width",
    description: "Stretches to the viewport width, keeping margins.",
    footer: Button({ variant: "outline", onclick: () => open(false) }, "Close"),
  }),
]);`,
    },
    {
      id: "fullscreen",
      label: "Fullscreen",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Modal } from "sigproui";

const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open fullscreen modal"),
  Modal({
    open,
    onOpenChange: (v) => open(v),
    fullscreen: true,
    title: "Fullscreen",
    description: "Takes over the whole screen.",
    footer: Button({ onclick: () => open(false) }, "Close"),
  }),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Modal body rendered between the header and footer; passed positionally after the props object.",
  },
  props: [
    { name: "open", type: "boolean | (() => boolean)", description: "Open state, usually a signal." },
    { name: "title / description", type: "Child", description: "Accessible dialog header." },
    { name: "footer", type: "Child", description: "Action buttons." },
    { name: "fullwidth", type: "boolean", default: "false", description: "Stretches the modal to the viewport width, keeping margins." },
    { name: "fullscreen", type: "boolean", default: "false", description: "Takes over the whole screen." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when opening or closing." },
  ],
};
