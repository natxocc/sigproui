import { signal } from "sigpro";
import { Button, Dialog } from "../../src/index.ts";
import type { DialogProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

const dialogProps = (v: Record<string, string>): Record<string, unknown> => ({
  open,
  onOpenChange: (next: boolean) => open(next),
  title: "Save changes?",
  description: "This action will update your profile.",
  ...(v.dismissible === "false" ? { dismissible: false } : {}),
  ...(v.showClose === "false" ? { showClose: false } : {}),
  ...(v.fullscreen === "true" ? { fullscreen: true } : {}),
  ...(v.fullwidth === "true" ? { fullwidth: true } : {}),
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
    Button({ onclick: () => open(false) }, "Save"),
  ],
  children: p("Dialog content…"),
});

export const dialogPage: ComponentPage = {
  id: "dialog",
  title: "Dialog",
  description:
    "Centered modal: focus trap, scroll lock, Escape and clicking outside to close.",
  playground: {
    options: [
      {
        id: "dismissible",
        label: "Dismissible",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
        hint: "Close with Escape or clicking the backdrop.",
      },
      {
        id: "showClose",
        label: "Close button",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      },
      {
        id: "fullwidth",
        label: "Full width",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Panel stretches to the viewport width, keeping margins.",
      },
      {
        id: "fullscreen",
        label: "Fullscreen",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Panel takes over the whole screen.",
      },
    ],
    render: (v) => [
      Button({ onclick: () => open(true) }, "Open dialog"),
      Dialog(dialogProps(v) as unknown as DialogProps),
    ],
    code: (v) => {
      const props = dialogProps(v);
      return `Dialog(${propsCode({
        open: "isOpen",
        onOpenChange: "(v) => isOpen(v)",
        title: props.title,
        description: props.description,
        dismissible: props.dismissible,
        showClose: props.showClose,
        fullscreen: props.fullscreen,
        fullwidth: props.fullwidth,
        footer: "[Button(…), Button(…)]",
      })}, p("Dialog content…"))`;
    },
  },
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
      description: "Accessible dialog header (aria-labelledby/describedby).",
    },
    {
      name: "footer",
      type: "Child",
      description: "Dialog actions.",
    },
    {
      name: "dismissible",
      type: "boolean",
      default: "true",
      description: "Close with Escape or clicking the backdrop.",
    },
    {
      name: "showClose",
      type: "boolean",
      default: "true",
      description: "Shows the X in the corner.",
    },
    {
      name: "fullwidth",
      type: "boolean",
      default: "false",
      description: "Stretches the panel to the viewport width, keeping margins.",
    },
    {
      name: "fullscreen",
      type: "boolean",
      default: "false",
      description: "Takes over the whole screen (no margins, border or radius).",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Body content.",
    },
  ],
};
