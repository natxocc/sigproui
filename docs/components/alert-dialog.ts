import { signal } from "sigpro";
import { AlertDialog, Button } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const alertDialogPage: ComponentPage = {
  id: "alert-dialog",
  title: "AlertDialog",
  description:
    "Blocking confirmation: no close button and Escape disabled.",
  examples: [
    {
      title: "Confirm destructive action",
      code: `const open = signal(false);

Button({ variant: "destructive", onclick: () => open(true) }, "Delete project")
AlertDialog({
  open,
  onOpenChange: (v) => open(v),
  title: "Delete project?",
  description: "This action cannot be undone.",
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
    Button({ variant: "destructive", onclick: () => open(false) }, "Delete"),
  ],
})`,
      element: [
        Button(
          { variant: "destructive", onclick: () => open(true) },
          "Delete project",
        ),
        AlertDialog({
          open,
          onOpenChange: (v) => open(v),
          title: "Delete project?",
          description: "This action cannot be undone.",
          footer: [
            Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
            Button(
              { variant: "destructive", onclick: () => open(false) },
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
      description: "Called when closing or opening.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Accessible dialog header.",
    },
    {
      name: "footer",
      type: "Child",
      description: "Confirmation actions.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Body content.",
    },
  ],
};
