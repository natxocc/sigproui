import { Checkbox } from "../../src/index.ts";
import { div, label } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const checkboxProps = (v: Record<string, string>): Record<string, unknown> => ({
  size: v.size as "sm" | "default" | "lg",
  ...(v.checked === "true" ? { checked: true } : {}),
  ...(v.indeterminate === "true" ? { indeterminate: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const checkboxPage: ComponentPage = {
  id: "checkbox",
  title: "Checkbox",
  description:
    "Native checkbox with its own styling; supports controlled, uncontrolled, and indeterminate.",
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
        id: "checked",
        label: "Checked",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
      {
        id: "indeterminate",
        label: "Indeterminate",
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
    render: (v) =>
      label({ class: "inline-flex items-center gap-2 demo-inline" }, [Checkbox(checkboxProps(v)), "I accept the terms"]),
    code: (v) =>
      `label({ class: "inline-flex items-center gap-2" }, [\n  Checkbox(${propsCode(checkboxProps(v))}),\n  "I accept the terms",\n])`,
  },
  examples: [
    {
      title: "States",
      code: `Checkbox({ checked: true })
Checkbox({ indeterminate: true })
Checkbox({ disabled: true })
Checkbox({ checked: true, disabled: true })`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Checkbox({ checked: true }),
        Checkbox({ indeterminate: true }),
        Checkbox({ disabled: true }),
        Checkbox({ checked: true, disabled: true }),
      ]),
    },
  ],
  options: [
    {
      name: "checked",
      type: "boolean | (() => boolean)",
      description: "Controlled state (reactive getter) or initial state.",
    },
    {
      name: "onCheckedChange",
      type: "(checked: boolean) => void",
      description: "Called when the state changes.",
    },
    {
      name: "indeterminate",
      type: "boolean | (() => boolean)",
      description: "Mixed state (dash instead of a check).",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables interaction.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Controls the control size.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
