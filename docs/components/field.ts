import { Field, Input, Textarea } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const fieldProps = (v: Record<string, string>): Record<string, unknown> => ({
  label: "Email",
  ...(v.description === "true"
    ? { description: "We don't share your email." }
    : {}),
  ...(v.required === "true" ? { required: true } : {}),
  ...(v.error === "true" ? { error: "That name is already in use." } : {}),
  ...(v.float === "true" ? { float: true } : {}),
});

export const fieldPage: ComponentPage = {
  id: "field",
  title: "Field",
  description:
    "Field combines label + control, with description, error, required and float for inputs, selects, comboboxes and textareas.",
  playground: {
    options: [
      {
        id: "description",
        label: "Description",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
      {
        id: "required",
        label: "Required",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Adds * to the label and the required attribute.",
      },
      {
        id: "error",
        label: "Error",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Sets aria-invalid and shows the message.",
      },
      {
        id: "float",
        label: "Float",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Label inside the control; moves up on focus or when filled.",
      },
    ],
    render: (v) =>
      div({ class: "w-full max-w-80" }, [
        Field(
          fieldProps(v),
          v.float === "true"
            ? Textarea({ placeholder: "Write something…" })
            : Input({ type: "email", placeholder: "you@email.com" }),
        ),
      ]),
    code: (v) =>
      `Field(${propsCode(fieldProps(v))},\n  ${v.float === "true" ? "Textarea(…)" : 'Input({ type: "email" })'})`,
  },
  options: [
    {
      name: "label",
      type: "Child",
      description: "Label automatically associated with the control.",
    },
    {
      name: "description",
      type: "Child",
      description: "Helper text below the label (aria-describedby).",
    },
    {
      name: "error",
      type: "Child",
      description: "Error message; marks the control as invalid.",
    },
    {
      name: "required",
      type: "boolean",
      description: "Adds * to the label and required to the control.",
    },
    {
      name: "float",
      type: "boolean",
      description: "Floating label inside the control.",
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      default: '"vertical"',
      description: "Layout of label and control.",
    },
  ],
};
