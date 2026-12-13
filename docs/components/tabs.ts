import { signal } from "sigpro";
import { Button, Tabs } from "../../src/index.ts";
import type { TabItem, TabsProps } from "../../src/index.ts";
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
    ...(v.closable === "true"
      ? {
          items: playgroundTabs,
          closable: true,
          onClose: (value: string) =>
            playgroundTabs(
              playgroundTabs().filter((t) => t.value !== value),
            ),
        }
      : { items }),
  }) as TabsProps;

const makeClosableItems = (): TabItem[] => [
  { value: "inbox", label: "Inbox", content: p("3 unread messages.") },
  { value: "docs", label: "Documents", content: p("Drafts and shared files.") },
  { value: "settings", label: "Settings", content: p("Workspace preferences.") },
];

const closableItems = signal<TabItem[]>(makeClosableItems());

const playgroundTabs = signal<TabItem[]>(makeClosableItems());

const boxedItems: TabItem[] = [
  { value: "account", label: "Account", content: p("Manage your name, email and preferences.") },
  { value: "password", label: "Password", content: p("Change your password and review sessions.") },
  { value: "invoices", label: "Invoices", content: p("Payment history and downloads.") },
];

export const tabsPage: ComponentPage = {
  id: "tabs",
  title: "Tabs",
  description:
    "Tabs with keyboard support (arrow keys, Home/End) and ARIA panel, in default, line, or boxed variant.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [
          { value: "default" },
          { value: "line" },
          { value: "boxed" },
        ],
        hint: "line underlines the active tab; boxed frames list and panel in a bordered box.",
      },
      {
        id: "closable",
        label: "Closable",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Close buttons on every tab; onClose removes the item.",
      },
    ],
    render: (v) =>
      v.closable === "true"
        ? [
            Tabs(tabsProps(v)),
            Button(
              {
                variant: "outline",
                size: "sm",
                onclick: () => playgroundTabs(makeClosableItems()),
              },
              "Reset tabs",
            ),
          ]
        : Tabs(tabsProps(v)),
    code: (v) =>
      v.closable === "true"
        ? `const tabs = signal<TabItem[]>([/* ... */])

Tabs({
  variant: ${JSON.stringify(v.variant)},
  items: tabs,
  closable: true,
  onClose: (v) => tabs(tabs().filter((t) => t.value !== v)),
})`
        : `Tabs(${propsCode({ variant: v.variant, items: "[…]" })})`,
  },
  examples: [
    {
      title: "Boxed variant",
      description:
        "A bordered frame in muted tones wraps the tab list and the panel card.",
      code: `Tabs({
  variant: "boxed",
  items: [
    { value: "account", label: "Account", content: p("Manage your name, email and preferences.") },
    { value: "password", label: "Password", content: p("Change your password and review sessions.") },
    { value: "invoices", label: "Invoices", content: p("Payment history and downloads.") },
  ],
})`,
      element: Tabs({ variant: "boxed", items: boxedItems }),
    },
    {
      title: "Closable tabs",
      description:
        "The list lives in a signal; closing a tab removes its item and unmounts it cleanly.",
      code: `const tabs = signal<TabItem[]>([
  { value: "inbox", label: "Inbox", content: p("3 unread messages.") },
  { value: "docs", label: "Documents", content: p("Drafts and shared files.") },
])

Tabs({
  items: tabs,
  closable: true,
  onClose: (v) => tabs(tabs().filter((t) => t.value !== v)),
})`,
      element: div({ class: "flex flex-col gap-3" }, [
        Tabs({
          items: closableItems,
          closable: true,
          onClose: (v) =>
            closableItems(
              closableItems().filter((t) => t.value !== v),
            ),
        }),
        Button(
          {
            variant: "outline",
            size: "sm",
            class: "self-start",
            onclick: () => closableItems(makeClosableItems()),
          },
          "Reset tabs",
        ),
      ]),
    },
  ],
  options: [
    {
      name: "items",
      type: "TabItem[] | (() => TabItem[])",
      description:
        "Static or reactive list; removed items unmount their trigger and panel.",
    },
    {
      name: "variant",
      type: '"default" | "line" | "boxed"',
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
      name: "closable",
      type: "boolean | (() => boolean)",
      default: "false",
      description: "Show a close button on every tab (per-item override available).",
    },
    {
      name: "onClose",
      type: "(value: string) => void",
      description: "Called when a tab is closed; remove the item from your list.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; merged with the internal ones.",
    },
  ],
};
