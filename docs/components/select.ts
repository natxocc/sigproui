import { signal } from "sigpro";
import { Select } from "../../src/index.ts";
import type { SelectProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const frameworks = [
  { value: "sigpro", label: "SigPro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "vue", label: "Vue", disabled: true },
];

const value = signal<string | null>(null);

const selectProps = (v: Record<string, string>): Record<string, unknown> => ({
  value,
  onValueChange: (next: string) => value(next),
  placeholder: "Choose a framework…",
  items: frameworks,
  side: v.side,
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const selectPage: ComponentPage = {
  id: "select",
  title: "Select",
  description:
    "Accessible listbox: arrows, Home/End, Enter/Space and typeahead. Closes with Escape or clicking outside.",
  playground: {
    options: [
      {
        id: "side",
        label: "Opening",
        values: [{ value: "bottom" }, { value: "top" }],
        hint: "Side where the menu opens.",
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
      div({ class: "flex flex-col gap-2 w-full max-w-88" }, [Select(selectProps(v) as SelectProps)]),
    code: (v) =>
      `Select(${propsCode({ ...selectProps(v), value: "framework", items: "[…]", onValueChange: "() => …" })})`,
  },
  examples: [
    {
      title: "Reactive value",
      code: `const framework = signal(null);

Select({
  value: framework,
  onValueChange: (v) => framework(v),
  placeholder: "Choose a framework…",
  items: [
    { value: "sigpro", label: "SigPro" },
    { value: "react", label: "React" },
    { value: "vue", label: "Vue", disabled: true },
  ],
})`,
      element: [
        div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
          Select({
            value,
            onValueChange: (v) => value(v),
            placeholder: "Choose a framework…",
            items: frameworks,
          }),
        ]),
        p({ class: "demo-state" }, () => `value = ${value() ?? "none"}`),
      ],
    },
  ],
  options: [
    {
      name: "items",
      type: "SelectItem[]",
      description: "Values, labels, and disabled state for each option.",
    },
    {
      name: "value",
      type: "string | null | (() => …)",
      description: "Controlled selection (reactive getter) or initial selection.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "Called when an option is chosen.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Text when there is no selection.",
    },
    {
      name: "side",
      type: '"top" | "bottom"',
      default: '"bottom"',
      description: "Side where the menu opens.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables the select.",
    },
  ],
};
