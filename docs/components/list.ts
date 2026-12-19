import type { ComponentPage } from "../page.ts";

export const listPage: ComponentPage = {
  id: "list",
  title: "List",
  isNew: true,
  description:
    "Vertical list of rich rows — avatar, header, subtitle, message preview, tags, timestamp, trailing content and keyboard-accessible selection. Built for inboxes and master lists; pair it with your detail pane.",
  demos: [
    {
      id: "inbox",
      label: "Inbox",
      code: `// Every field is optional: avatar (AvatarProps or custom node), title,
// subtitle, description preview, time, tags, unread emphasis, trailing
// content and selection. Click or use ArrowUp/ArrowDown + Enter.
const selected = signal("ana");
const emails = [
  {
    id: "ana",
    avatar: { text: "AN" },
    title: "Ana López",
    subtitle: "Deploy finished",
    description: "The build is green, the changelog is updated and the docs went live. Let me know if you want me to tag the release.",
    time: "10:24",
    unread: true,
    tags: [{ label: "Work", variant: "info" }, { label: "Urgent", variant: "error" }],
    trailing: Icon({ name: "star", size: 16 }),
  },
  {
    id: "github",
    avatar: { text: "GH" },
    title: "GitHub",
    subtitle: "[sigproui] PR #42 merged",
    description: "Your pull request was merged into main.",
    time: "09:10",
    tags: [{ label: "Notifications", variant: "secondary" }],
  },
  {
    id: "billing",
    avatar: { text: "B" },
    title: "Billing",
    subtitle: "Your monthly invoice",
    description: "Invoice #2026-12 is ready to download.",
    time: "Yesterday",
    tags: [{ label: "Finance", variant: "outline" }],
  },
  {
    id: "design",
    avatar: { text: "DW" },
    title: "Design Weekly",
    subtitle: "Five compact UI patterns",
    description: "Dense lists, quiet headers and why spacing is a feature.",
    time: "Mon",
    tags: [{ label: "Newsletter", variant: "success" }],
  },
];

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:34rem;" }, [
  List({ items: emails, selected, onSelect: (id) => selected(id) }),
  span({ style: "font-size:.75rem;color:var(--muted-foreground);" }, () => "Selected: " + selected()),
]);`,
    },
    {
      id: "compact",
      label: "Compact without dividers",
      code: `// dividers: false removes row separators; trailing, tags and custom
// children compose any row layout.
const selected = signal("notifications");

return div({ class: "w-full", style: "max-width:26rem;" }, [
  List({
    dividers: false,
    selected,
    onSelect: (id) => selected(id),
    items: [
      { id: "inbox", avatar: { text: "IN" }, title: "Inbox", subtitle: "3 unread messages", time: "12", unread: true },
      { id: "starred", avatar: { text: "ST" }, title: "Starred", subtitle: "2 conversations", time: "4" },
      { id: "notifications", avatar: { text: "NO" }, title: "Notifications", subtitle: "Mentions and updates", tags: [{ label: "New", variant: "info" }] },
    ],
  }),
]);`,
    },
  ],
  props: [
    { name: "items", type: "ListItem[] | (() => ListItem[])", description: "Rows rendered from this array. Replacing or mutating it reactively re-renders the list.", of: [
      { name: "id", type: "string", description: "Stable id used for selection; defaults to the array index." },
      { name: "avatar", type: "AvatarProps | Child", description: "Avatar data or a custom leading node shown at the start of the row." },
      { name: "title", type: "Child", description: "Primary line (sender name, title…)." },
      { name: "subtitle", type: "Child", description: "Secondary line (subject, address…)." },
      { name: "description", type: "Child", description: "Muted preview text, clamped to two lines." },
      { name: "tags", type: "Array<string | { label, variant? }>", description: "Small labels rendered as Tag components." },
      { name: "time", type: "Child", description: "Timestamp shown at the top-right of the row." },
      { name: "unread", type: "boolean | (() => boolean)", default: "false", description: "Emphasizes the row with a bold title and a dot." },
      { name: "trailing", type: "Child", description: "Extra trailing content (status icon, action…). Buttons inside don't trigger row selection." },
      { name: "children", type: "Child", description: "Extra content under the preview." },
      { name: "disabled", type: "boolean", description: "Disables selection and dims the row." },
      { name: "onclick", type: "(e: Event) => void", description: "Extra click handler; runs after selection." },
    ] },
    { name: "selected", type: "string | null | (() => string | null)", description: "Selected item id. Getter → controlled, plain value → initial." },
    { name: "onSelect", type: "(id, item) => void", description: "Called when a row is selected by click or keyboard." },
    { name: "dividers", type: "boolean", default: "true", description: "Show divider lines between rows." },
  ],
};
