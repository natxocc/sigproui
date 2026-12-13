import { signal } from "sigpro";
import { Button, Command, CommandDialog, toast } from "../../src/index.ts";
import type { CommandProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "home", label: "Go to home", group: "Navigation", shortcut: "G H" },
  { value: "docs", label: "Open documentation", group: "Navigation", shortcut: "G D" },
  { value: "profile", label: "Edit profile", group: "Account" },
  { value: "theme", label: "Change theme", group: "Account", shortcut: "⌘T" },
  { value: "logout", label: "Log out", group: "Account", disabled: true },
];

const commandOpen = signal(false);

const commandProps = (v: Record<string, string>): CommandProps =>
  ({
    items,
    placeholder: "Type a command…",
    ...(v.creatable === "true"
      ? { onCreate: (value: string) => toast(`Create: ${value}`) }
      : {}),
    onSelect: (value: string) => toast(`Command: ${value}`),
  }) as CommandProps;

export const commandPage: ComponentPage = {
  id: "command",
  title: "Command",
  description:
    "Command palette with search, groups, shortcuts, and keyboard navigation.",
  playground: {
    options: [
      {
        id: "creatable",
        label: "Create if it does not exist",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Shows a Create 'X' row with what you typed.",
      },
    ],
    render: (v) => Command(commandProps(v)),
    code: (v) =>
      `Command(${propsCode({ ...commandProps(v), items: "[…]" })})`,
  },
  examples: [
    {
      title: "CommandDialog",
      code: `CommandDialog({
  open: commandOpen,
  onOpenChange: (v) => commandOpen(v),
  items,
  onSelect: (value) => toast(value),
})`,
      element: [
        Button(
          { variant: "outline", onclick: () => commandOpen(true) },
          "Open CommandDialog",
        ),
        CommandDialog({
          open: commandOpen,
          onOpenChange: (v) => commandOpen(v),
          items,
          placeholder: "Type a command…",
          onSelect: (v) => toast(`Executed: ${v}`),
        }),
      ],
    },
  ],
  options: [
    {
      name: "items",
      type: "CommandItem[]",
      description: "Value, label, group, shortcut, icon, and disabled state.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Search input text.",
    },
    {
      name: "empty",
      type: "string",
      description: "Message when there are no results.",
    },
    {
      name: "onSelect",
      type: "(value: string) => void",
      description: "Called when an item is chosen with Enter or click.",
    },
    {
      name: "onCreate / createLabel",
      type: "(value: string) => void and (value) => string",
      description: "Create 'X' row when what you typed does not match any item.",
    },
  ],
};
