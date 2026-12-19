import type { ComponentPage } from "../page.ts";

export const messagePage: ComponentPage = {
  id: "message",
  title: "Message",
  description:
    "The versatile conversation block: avatar, header, timestamp, semantic variants, reactions and footer — a Message without avatar/header is just a bubble. MessageGroup stacks them; Chat wraps the whole scrolling behavior.",
  demos: [
    {
      id: "conversation",
      label: "Conversation",
      code: `return MessageGroup(
  Message({
    align: "start",
    avatar: { alt: "Rocío", size: "sm" },
    header: "Rocío",
    time: "10:24",
    variant: "secondary",
    reactions: span("👍 2"),
  }, "Have you checked the log? Yesterday the deploy failed."),
  Message({
    align: "end",
    avatar: { alt: "You", size: "sm" },
    header: "You",
    time: "10:25",
    variant: "default",
    status: "read",
    footer: [Button({ variant: "ghost", size: "sm" }, "Copy")],
  }, "Yes, I just pushed the changes. Try again."),
);`,
    },
    {
      id: "variants",
      label: "Variants",
      code: `const variants = [
  "default",
  "secondary",
  "muted",
  "tinted",
  "outline",
  "ghost",
  "info",
  "success",
  "warning",
  "error",
];

return div({ class: "flex flex-wrap items-center gap-2" },
  variants.map((variant) => Message({ variant }, variant)),
);`,
    },
    {
      id: "metadata",
      label: "Header metadata",
      code: `return Message({
  align: "end",
  avatar: { alt: "You", size: "sm" },
  header: "You · 01/01/2026 10:25 · edited Today 01:22",
}, "Yes, I just pushed the changes.");`,
    },
  ],
  props: [
    { name: "align", type: '"start" | "end"', default: '"start"', description: "Side of the conversation." },
    { name: "avatar", type: "AvatarProps | Child", description: "Avatar data or a custom node shown beside the message." },
    { name: "header", type: "Child", description: "Header content, typically the sender name." },
    { name: "time", type: "Child", description: "Timestamp shown beside the header with its own quieter style (lighter weight, tabular numerals)." },
    { name: "variant", type: "MessageVariant", default: '"default"', description: "Visual variant of the message surface." },
    { name: "reactions", type: "Child | Child[]", description: "Reaction chips anchored to the bubble." },
    { name: "status", type: '"sent" | "delivered" | "read" | "partial"', description: "WhatsApp-style delivery ticks in the footer row: ✓ sent, ✓✓ grey delivered, ✓✓ blue read; \"partial\" (group chats where only some members have read it) shows one grey tick plus one blue tick." },
    { name: "footer", type: "Child | Child[]", description: "Extra footer content (actions, notes), aligned with the bubble's edge below it." },
    { name: "children", type: "Child | Child[]", description: "Message content rendered inside the bubble." },
    { name: "MessageGroup", type: "wrapper", description: "Stacks consecutive messages ({ class? }, children)." },
  ],
};
