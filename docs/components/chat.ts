import type { ComponentPage } from "../page.ts";

export const chatPage: ComponentPage = {
  id: "chat",
  title: "Chat",
  isNew: true,
  description:
    "The complete conversation kit in one component: a scroll area that sticks to the bottom as new messages arrive (and counts what you missed while reading history), a jump-to-latest button with an unread counter, and an optional typing row. Compose the message list yourself with Message; put your composer (Input/Editor) outside, below.",
  demos: [
    {
      id: "conversation",
      label: "Live conversation",
      code: `// The full kit in action: incoming messages stick to the bottom while you are
// pinned; scroll up and they get counted by the jump button. Each sender gets
// an Avatar (initials come from \`alt\`), reactions anchor to the bubble border,
// and the avatar sits at the bubble's lower edge — Telegram-style.
const msgs = signal([
  { from: "Ana", text: "Did you deploy?" },
  { from: "you", text: "The build is green." },
]);
const count = signal(0);
const typing = signal(false);

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Chat({ style: "height:16rem;", threshold: 48, typing },
    Message({ items: () => msgs().map((m) => {
      const mine = m.from === "you";
      return {
        align: mine ? "end" : "start",
        variant: mine ? undefined : "secondary",
        avatar: { alt: m.from, size: "sm" },
        reactions: !mine && count() % 2 === 0 ? span("👍 1") : null,
        content: m.text,
      };
    }) }),
  ),
  div({ class: "flex gap-2" }, [
    Button({ size: "sm", onclick: () => { count(count() + 1); typing(true); setTimeout(() => { msgs([...msgs(), \`Incoming #\${count()}\`]); typing(false); }, 900); } }, "Receive message"),
    Button({ size: "sm", variant: "outline", onclick: () => msgs(msgs().slice(1)) }, "Drop oldest"),
  ]),
  span({ style: "font-size:.75rem;color:var(--muted-foreground);" },
    "Scroll up, then receive messages: the jump button counts them. Stay at the bottom and new ones stick automatically."),
]);`,
    },
    {
      id: "avatars",
      label: "Avatars & reactions",
      code: `// Avatars anchor to the bottom of each message (level with the bubble's lower
// edge), not to the header. A one-liner reads as avatar-height = bubble-height;
// a multi-line message keeps the avatar at its tip, like Telegram. One Message
// call renders the whole stack from its items list.
return div({ class: "flex flex-col gap-2 w-full", style: "max-width:30rem;" }, [
  Message({
    items: [
      { align: "start", avatar: { alt: "Rocío López", size: "sm" }, header: "Rocío", time: "10:24", content: "Short one." },
      { align: "start", avatar: { alt: "Rocío López", size: "sm" }, content: "This reply is long enough to wrap onto several lines, so the bubble grows taller while the avatar stays anchored at its bottom edge — exactly like Telegram does with grouped messages." },
      { align: "start", avatar: { alt: "Rocío López", size: "sm" }, time: "10:26", reactions: span("👍 2 · ❤️ 1"), content: "Reactions ride on the bubble border." },
    ],
  }),
  Message({ items: [{ align: "end", variant: "tinted", avatar: { text: "YO", size: "sm" }, status: "read", content: "Your own messages can carry an avatar too — or drop it for a cleaner right column." }] }),
]);`,
    },
    {
      id: "typing",
      label: "Typing row",
      code: `// typing accepts a boolean (dots only) or a string (dots + visible text).
return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Chat({ style: "height:10rem;", typing: "Ana is typing…" },
    Message({ items: [
      { align: "start", avatar: { text: "A", size: "sm" }, content: "Hey — are you there?" },
      { align: "end", content: "Yes, writing the reply now." },
    ] }),
  ),
]);`,
    },
  ],
  props: [
    { name: "typing", type: "boolean | string | (() => …)", description: "Typing row under the message list: true shows the bouncing dots (Spinner typing variant), a string shows dots + that text." },
    { name: "threshold", type: "number | (() => number)", default: "64", description: "Distance (px) from the bottom that still counts as pinned to the latest message." },
    { name: "Chat children", type: "Child | Child[]", description: "Message list — usually a reactive function child over your messages signal." },
  ],
};
