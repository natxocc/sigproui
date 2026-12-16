import { Input } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const inputProps = (v: Record<string, string>): Record<string, unknown> => ({
  type: v.type,
  placeholder: "you@email.com",
  ...(v.size ? { size: v.size } : {}),
  ...(v.invalid === "true" ? { invalid: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const inputPage: ComponentPage = {
  id: "input",
  title: "Input",
  description:
    "Self-styled text field with focus, hover and invalid state.",
  playground: {
    options: [
      {
        id: "type",
        label: "Type",
        values: [
          { value: "text" },
          { value: "email" },
          { value: "password" },
          { value: "search" },
        ],
        hint: "Native input type.",
      },
      {
        id: "size",
        label: "Size",
        values: [
          { value: "", label: "standard" },
          { value: "sm" },
          { value: "lg" },
        ],
        default: "",
        hint: "Field height and typography.",
      },
      {
        id: "invalid",
        label: "Invalid",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Sets aria-invalid and turns the border red.",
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
    render: (v) => Input(inputProps(v)),
    code: (v) => `Input(${propsCode(inputProps(v))})`,
  },
  examples: [
    {
      title: "Sizes",
      code: `Input({ size: "sm", placeholder: "Small" })
Input({ placeholder: "Default" })
Input({ size: "lg", placeholder: "Large" })`,
      element: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
        Input({ size: "sm", placeholder: "Small" }),
        Input({ placeholder: "Default" }),
        Input({ size: "lg", placeholder: "Large" }),
      ]),
    },
    {
      title: "States",
      code: `Input({ type: "email", placeholder: "you@email.com" })
Input({ invalid: true, placeholder: "Invalid field" })
Input({ disabled: true, placeholder: "Disabled", value: "Not editable" })`,
      element: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
        Input({ type: "email", placeholder: "you@email.com" }),
        Input({ invalid: true, placeholder: "Invalid field" }),
        Input({
          disabled: true,
          placeholder: "Disabled",
          value: "Not editable",
        }),
      ]),
    },
  ],
  options: [
    {
      name: "type",
      type: "string",
      default: '"text"',
      description: "Native input type (text, email, password…).",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      description: "Height and typography. Omit for the standard size.",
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
      description: "Extra classes; combined with the internal ones.",
    },
    {
      name: "placeholder, disabled, id…",
      type: "Native attributes",
      description: "Any <input> attribute is forwarded.",
    },
  ],
};
