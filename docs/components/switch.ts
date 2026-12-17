import { Switch } from "../../src/index.ts";
import { div, label, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const switchProps = (v: Record<string, string>): Record<string, unknown> => ({
  size: v.size as "sm" | "default" | "lg",
  ...(v.checked === "true" ? { checked: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const switchPage: ComponentPage = {
  id: "switch",
  title: "Switch",
  description: "Two-state switch with role=\"switch\".",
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
        id: "disabled",
        label: "Disabled",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
    ],
    render: (v) =>
      label({ class: "inline-flex items-center gap-2 demo-inline" }, [
        Switch(switchProps(v)),
        span("Notifications"),
      ]),
    code: (v) =>
      `label({ class: "inline-flex items-center gap-2" }, [\n  Switch(${propsCode(switchProps(v))}),\n  "Notifications",\n])`,
  },
  examples: [
    {
      title: "Controlled with a signal",
      code: `const enabled = signal(true)
Switch({
  checked: enabled,
  onCheckedChange: (v) => enabled(v),
})`,
      element: div({ class: "flex flex-wrap gap-4" }, [
        label({ class: "inline-flex items-center gap-2 demo-inline" }, [
          Switch({ checked: true }),
          span("Active"),
        ]),
        label({ class: "inline-flex items-center gap-2 demo-inline" }, [
          Switch({ checked: false }),
          span("Inactive"),
        ]),
        label({ class: "inline-flex items-center gap-2 demo-inline" }, [
          Switch({ disabled: true }),
          span("Disabled"),
        ]),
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
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables interaction.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Controls the switch size.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
