import { Tabs } from "../../src/index.ts";
import type { TabsProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "cuenta", label: "Account", content: p("Manage your name, email and preferences.") },
  { value: "password", label: "Password", content: p("Change your password and review sessions.") },
  { value: "facturas", label: "Invoices", content: p("Payment history and downloads.") },
];

const tabsProps = (v: Record<string, string>): TabsProps =>
  ({
    variant: v.variant,
    items,
  }) as TabsProps;

export const tabsPage: ComponentPage = {
  id: "tabs",
  title: "Tabs",
  description:
    "Tabs with keyboard support (arrow keys, Home/End) and ARIA panel, in default or line variant.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [{ value: "default" }, { value: "line" }],
        hint: "line removes the background and underlines the active tab.",
      },
    ],
    render: (v) => Tabs(tabsProps(v)),
    code: (v) => `Tabs(${propsCode({ variant: v.variant, items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "TabItem[]",
      description: "Value, label, content and disabled state.",
    },
    {
      name: "variant",
      type: '"default" | "line"',
      default: '"default"',
      description: "Style of the tab list.",
    },
    {
      name: "value",
      type: "string | (() => string)",
      description: "Controlled or initial active tab.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "Called when the tab changes.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; merged with the internal ones.",
    },
  ],
};
