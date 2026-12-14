import { signal } from "sigpro";
import { Button, Modal } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const modalPage: ComponentPage = {
  id: "modal",
  title: "Modal",
  description:
    "Blocking confirmation modal: no close button and Escape/backdrop dismiss disabled.",
  examples: [
    {
      title: "Confirm deletion",
      code: `const open = signal(false);

Button({ variant: "error", onclick: () => open(true) }, "Delete project")
Modal({
  open,
  onOpenChange: (v) => open(v),
  title: "Delete project?",
  description: "This action cannot be undone.",
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
    Button({ variant: "error", onclick: () => open(false) }, "Delete"),
  ],
})`,
      element: [
        Button(
          { variant: "error", onclick: () => open(true) },
          "Delete project",
        ),
        Modal({
          open,
          onOpenChange: (v) => open(v),
          title: "Delete project?",
          description: "This action cannot be undone.",
          footer: [
            Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
            Button(
              { variant: "error", onclick: () => open(false) },
              "Delete",
            ),
          ],
        }),
      ],
    },
  ],
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Open state, usually a signal.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Called when opening or closing.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Accessible dialog header.",
    },
    {
      name: "footer",
      type: "Child",
      description: "Action buttons.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Body content.",
    },
  ],
};
