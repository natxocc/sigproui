import type { ComponentPage } from "../page.ts";

export const listPage: ComponentPage = {
  id: "list",
  title: "List",
  description:
    "Vertical list of rich rows — leading avatar, title + time, subtitle + icons, preview, tags, a third actions column and keyboard-accessible selection. Built for inboxes and master lists; pair it with your detail pane.",
  demos: [
    {
      id: "inbox",
      label: "Inbox",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Icon, List } from "sigproui";

// Every field is optional: avatar (AvatarProps or custom node), title,
// subtitle, description preview, time, icons, tags, unread emphasis,
// trailing actions and selection. Click or use ArrowUp/ArrowDown + Enter.
const selected = signal("github");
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
    icons: div({ class: "flex items-center gap-1" }, [
      Icon({ name: "paperclip", size: 14 }),
      Icon({ name: "star", size: 14 }),
    ]),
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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { List } from "sigproui";

// dividers: false removes row separators; icons, tags and custom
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
    {
      id: "playlist",
      label: "Playlist actions",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, List } from "sigproui";

// The third column (trailing) holds actions. Here a play button per row:
// buttons inside a row never trigger selection.
const selected = signal("night");
const tracks = [
  {
    id: "night",
    avatar: { text: "ND" },
    title: "Night Drive",
    subtitle: "The Midnight",
    time: "4:32",
    tags: [{ label: "Synthwave", variant: "info" }],
    trailing: Button({ variant: "ghost", size: "icon", "aria-label": "Play Night Drive" }, "▶"),
  },
  {
    id: "sunset",
    avatar: { text: "SR" },
    title: "Sunset Runner",
    subtitle: "Neon Coast",
    time: "3:18",
    tags: [{ label: "Chill", variant: "success" }],
    trailing: Button({ variant: "ghost", size: "icon", "aria-label": "Play Sunset Runner" }, "▶"),
  },
  {
    id: "gravity",
    avatar: { text: "GV" },
    title: "Gravity",
    subtitle: "Low Orbit",
    time: "5:07",
    tags: [{ label: "Ambient", variant: "secondary" }],
    trailing: Button({ variant: "ghost", size: "icon", "aria-label": "Play Gravity" }, "▶"),
  },
];

return div({ class: "w-full", style: "max-width:28rem;" }, [
  List({ items: tracks, selected, onSelect: (id) => selected(id) }),
]);`,
    },
    {
      id: "reorder",
      label: "Drag and drop",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { List } from "sigproui";

// Enable draggable rows and reorder the source array on drop.
const items = signal([
  { id: "inbox", avatar: { text: "IN" }, title: "Inbox", subtitle: "3 unread messages" },
  { id: "starred", avatar: { text: "ST" }, title: "Starred", subtitle: "2 conversations" },
  { id: "sent", avatar: { text: "SE" }, title: "Sent", subtitle: "Last: yesterday" },
  { id: "archive", avatar: { text: "AR" }, title: "Archive", subtitle: "128 conversations" },
]);

const onReorder = (from, to) => {
  const next = items().slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  items(next);
};

return div({ class: "w-full", style: "max-width:26rem;" }, [
  List({ items, draggable: true, onReorder }),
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
      { name: "time", type: "Child", description: "Timestamp shown at the right of the title line." },
      { name: "icons", type: "Child", description: "Icons shown at the right of the subtitle line (attachment, favorite, flag…)." },
      { name: "unread", type: "boolean | (() => boolean)", default: "false", description: "Emphasizes the row with a left accent bar and bold title/subtitle." },
      { name: "trailing", type: "Child", description: "Third column for actions (play button…), centered vertically. Buttons inside don't trigger row selection." },
      { name: "children", type: "Child", description: "Extra content under the preview." },
      { name: "disabled", type: "boolean", description: "Disables selection and dims the row." },
      { name: "onclick", type: "(e: Event) => void", description: "Extra click handler; runs after selection." },
    ] },
    { name: "sections", type: "ListSection[] | (() => ListSection[])", description: "Grouped rows with section labels (date buckets, categories, …). Replaces `items` when provided. Each section is `{ id?, label?, items: ListItem[] }`.", of: [
      { name: "id", type: "string", description: "Stable section key; defaults to the section index." },
      { name: "label", type: "Child", description: "Heading rendered above the section rows." },
      { name: "items", type: "ListItem[]", description: "Rows belonging to the section (same shape as `items`)." },
    ] },
    { name: "selected", type: "string | null | (() => string | null)", description: "Selected item id. Getter → controlled, plain value → initial." },
    { name: "onSelect", type: "(id, item) => void", description: "Called when a row is selected by click or keyboard." },
    { name: "onDoubleClick", type: "(id, item, event) => void", description: "Called when a row is double-clicked. Nested buttons, links and checkboxes are ignored; useful to open a detail window or edit dialog." },
    { name: "selectedIds", type: "string[] | (() => string[])", description: "Checked row ids for checkbox multi-selection. Getter → controlled, plain array → seed. Showing this prop (or `onSelectionChange`) adds a checkbox column." },
    { name: "onSelectionChange", type: "(ids: string[]) => void", description: "Called when a row checkbox toggles. Row clicks still fire `onSelect`." },
    { name: "dividers", type: "boolean", default: "true", description: "Show divider lines between rows." },
    { name: "draggable", type: "boolean", default: "false", description: "Enables native drag and drop row reordering." },
    { name: "onReorder", type: "(fromIndex, toIndex) => void", description: "Called when a row is dropped at a new position." },
  ],
};
