import type { ComponentPage } from "../page.ts";

export const itemPage: ComponentPage = {
  id: "item",
  title: "Item",
  description:
    "Composable row primitive: leading media, title/subtitle/description, meta/icons, tags, trailing actions and extra content. Used by List internally and useful on its own for notifications, inbox rows, activity feeds, file rows and search results.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Badge, Icon, Item } from "sigproui";

return div({ class: "flex flex-col gap-0 w-full", style: "max-width:28rem;" }, [
  Item({
    leading: { text: "AN", alt: "Ana López" },
    title: "Ana López",
    subtitle: "Deploy finished",
    description: "The build is green and ready to ship.",
    meta: "10:24",
    unread: true,
  }),
  Item({
    leading: { text: "BR", alt: "Bruno" },
    title: "Bruno",
    subtitle: "Review requested",
    description: "Can you take a look at the API changes?",
    meta: "09:10",
    trailing: Badge({ dot: true, variant: "info" }, Icon({ name: "chevron-right", size: 16 })),
  }),
]);`,
    },
    {
      id: "notification",
      label: "Notification row",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card, Icon, Item } from "sigproui";

return Card({ title: "Notifications" },
  div({ class: "flex flex-col" }, [
    Item({
      leading: Icon({ name: "circle-check", size: 20, style: "color:var(--success);" }),
      title: "Build passed",
      description: "main · 2 minutes ago",
      trailing: Button({ variant: "ghost", size: "sm" }, "View"),
      interactive: true,
    }),
    Item({
      leading: Icon({ name: "triangle-alert", size: 20, style: "color:var(--warning);" }),
      title: "Quota warning",
      description: "Storage is at 92%.",
      trailing: Button({ variant: "ghost", size: "sm" }, "Fix"),
      interactive: true,
    }),
  ]),
);`,
    },
  ],
  props: [
    { name: "leading", type: "AvatarProps | Child", description: "Leading media: Avatar props or any custom node (icon, checkbox, etc.)." },
    { name: "title", type: "Child", description: "Primary line." },
    { name: "subtitle", type: "Child", description: "Secondary line." },
    { name: "description", type: "Child", description: "Muted preview/description text." },
    { name: "meta", type: "Child", description: "Right side of the title line (time, date, status)." },
    { name: "icons", type: "Child", description: "Right side of the subtitle line." },
    { name: "tags", type: "ListTagInput[]", description: "Small tags rendered below the description." },
    { name: "trailing", type: "Child", description: "Trailing slot for actions or secondary content." },
    { name: "unread", type: "boolean | (() => boolean)", description: "Shows the unread accent/weight treatment." },
    { name: "selected", type: "boolean | (() => boolean)", description: "Marks the row as selected." },
    { name: "disabled", type: "boolean", description: "Disables interaction." },
    { name: "interactive", type: "boolean | (() => boolean)", description: "Enables hover/cursor affordance." },
  ],
};
