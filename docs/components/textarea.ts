import { Textarea } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const textareaProps = (v: Record<string, string>): Record<string, unknown> => ({
  placeholder: "Write your biography…",
  ...(v.size !== "default" ? { size: v.size } : {}),
  ...(v.invalid === "true" ? { invalid: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const textareaPage: ComponentPage = {
  id: "textarea",
  title: "Textarea",
  description: "Multiline text area with the same states as Input.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [
          { value: "sm", label: "sm" },
          { value: "default", label: "default" },
          { value: "lg", label: "lg" },
        ],
      },
      {
        id: "invalid",
        label: "Invalid",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
      {
        id: "disabled",
        label: "Disabled",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
    ],
    render: (v) => Textarea(textareaProps(v)),
    code: (v) => `Textarea(${propsCode(textareaProps(v))})`,
  },
  examples: [
    {
      title: "With value",
      code: `Textarea({ value: "Hello, I'm Ada.", rows: 3 })`,
      element: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
        Textarea({ value: "Hello, I'm Ada.", rows: 3 }),
      ]),
    },
  ],
  options: [
    {
      name: "size",
      type: '"sm" | "default" | "lg" | (() => ...)',
      default: "default",
      description: "Control size. Omit for the default size.",
    },
    {
      name: "invalid",
      type: "boolean | (() => boolean)",
      description: "Marks the field as invalid (style + aria-invalid).",
    },
    {
      name: "value",
      type: "string | (() => string)",
      description: "Controlled or initial value.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; merged with the internal ones.",
    },
    {
      name: "rows, placeholder, disabled…",
      type: "Native attributes",
      description: "Any <textarea> attribute is forwarded.",
    },
  ],
};
