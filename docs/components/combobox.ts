import { signal } from "sigpro";
import { Combobox } from "../../src/index.ts";
import type { ComboboxProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const framework = signal<string | null>(null);

const items = [
  { value: "sigpro", label: "SigPro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "vue", label: "Vue (disabled)", disabled: true },
];

const comboProps = (v: Record<string, string>): ComboboxProps =>
  ({
    value: framework,
    onValueChange: (next: string) => framework(next),
    placeholder: "Choose a framework…",
    items,
    size: v.size === "sm" ? "sm" : v.size === "lg" ? "lg" : undefined,
    ...(v.creatable === "true" ? { creatable: true } : {}),
  }) as ComboboxProps;

export const comboboxPage: ComponentPage = {
  id: "combobox",
  title: "Combobox",
  description:
    "Select with search: type to filter and press Enter to choose. With creatable you can add a value that is not in the list.",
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
        id: "creatable",
        label: "Creatable",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Shows Create 'X' when what you typed does not exist.",
      },
    ],
    render: (v) => div({ class: "flex flex-col gap-2 w-full max-w-88" }, [Combobox(comboProps(v))]),
    code: (v) =>
      `Combobox(${propsCode({ ...comboProps(v), value: "framework", items: "[…]", onValueChange: "(v) => framework(v)" })})`,
  },
  examples: [
    {
      title: "Sizes",
      description: "Same three control sizes as Input/Select.",
      code: `Combobox({ size: "sm", items, placeholder: "Small" })
Combobox({ items, placeholder: "Default" })
Combobox({ size: "lg", items, placeholder: "Large" })`,
      element: div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
        Combobox({ size: "sm", items, placeholder: "Small" }),
        Combobox({ items, placeholder: "Default" }),
        Combobox({ size: "lg", items, placeholder: "Large" }),
      ]),
    },
    {
      title: "Selected value",
      code: `Combobox({ value: framework, onValueChange: (v) => framework(v), items })`,
      element: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
        Combobox({
          value: framework,
          onValueChange: (v) => framework(v),
          items,
        }),
        p({ class: "demo-state" }, () => `value = ${framework() ?? "none"}`),
      ]),
    },
  ],
  options: [
    {
      name: "items",
      type: "ComboboxItem[]",
      description: "Values, labels, and disabled state.",
    },
    {
      name: "value / onValueChange",
      type: "string | null | (() => …) and callback",
      description: "Controlled selection (getter) or initial selection.",
    },
    {
      name: "creatable",
      type: "boolean",
      description: "Allows creating the typed value.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Control size.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Text when there is no selection.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables the field.",
    },
  ],
};
