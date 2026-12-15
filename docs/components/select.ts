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
const multiValue = signal<string[]>([]);

const selectProps = (v: Record<string, string>): Record<string, unknown> => {
  const multiple = v.multiple === "true";
  return {
    value: multiple ? multiValue : value,
    onValueChange: (next: string | string[]) => {
      if (multiple) multiValue(Array.isArray(next) ? next : [next]);
      else if (typeof next === "string") value(next);
    },
    placeholder: multiple ? "Choose frameworks…" : "Choose a framework…",
    items: frameworks,
    multiple,
    size: v.size === "sm" ? "sm" : v.size === "lg" ? "lg" : undefined,
    side: v.side,
    ...(v.disabled === "true" ? { disabled: true } : {}),
  };
};

export const selectPage: ComponentPage = {
  id: "select",
  title: "Select",
  description:
    "Accessible listbox: arrows, Home/End, Enter/Space and typeahead. Closes with Escape or clicking outside.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [
          { value: "default", label: "default" },
          { value: "sm", label: "sm" },
          { value: "lg", label: "lg" },
        ],
      },
      {
        id: "side",
        label: "Opening",
        values: [{ value: "bottom" }, { value: "top" }],
        hint: "Side where the menu opens.",
      },
      {
        id: "multiple",
        label: "Multiple",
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
      div({ class: "flex flex-col gap-2 w-full max-w-88" }, [Select(selectProps(v) as SelectProps)]),
    code: (v) =>
      `Select(${propsCode({ ...selectProps(v), value: "framework", items: "[…]", onValueChange: "() => …" })})`,
  },
  examples: [
    {
      title: "Multiple selection",
      description: "Use multiple: true to select several values. The trigger shows selected labels.",
      code: `const values = signal<string[]>([]);

Select({
  multiple: true,
  value: values,
  onValueChange: (v) => values(v as string[]),
  placeholder: "Choose frameworks…",
  items: frameworks,
})`,
      element: (() => {
        const values = signal<string[]>(["sigpro"]);
        return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
          Select({
            multiple: true,
            value: values,
            onValueChange: (v) => values(Array.isArray(v) ? v : [v]),
            placeholder: "Choose frameworks…",
            items: frameworks,
          }),
          p({ class: "demo-state" }, () => `value = [${values().join(", ")}]`),
        ]);
      })(),
    },
    {
      title: "Sizes",
      description: "Same three control sizes as Input.",
      code: `Select({ size: "sm", items, placeholder: "Small" })
Select({ items, placeholder: "Default" })
Select({ size: "lg", items, placeholder: "Large" })`,
      element: div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
        Select({ size: "sm", items: frameworks, placeholder: "Small" }),
        Select({ items: frameworks, placeholder: "Default" }),
        Select({ size: "lg", items: frameworks, placeholder: "Large" }),
      ]),
    },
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
            onValueChange: (v) => { if (typeof v === "string") value(v); },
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
      name: "multiple",
      type: "boolean",
      default: "false",
      description: "Allow selecting multiple values (value/onValueChange use string[]).",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Text when there is no selection.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Control size.",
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
