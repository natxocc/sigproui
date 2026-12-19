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
      code: `const msgs = signal(["Did you deploy?", "The build is green."]);
const count = signal(0);
const typing = signal(false);

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Chat({ style: "height:16rem;", threshold: 48, typing },
    () => msgs().map((m, i) =>
      Message({ align: i % 2 === 0 ? "start" : "end", variant: i % 2 === 0 ? "secondary" : undefined }, m),
    ),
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
      id: "typing",
      label: "Typing row",
      code: `// typing accepts a boolean (dots only) or a string (dots + visible text).
return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Chat({ style: "height:10rem;", typing: "Ana is typing…" }, [
    Message({ align: "start", avatar: { text: "A", size: "sm" } }, "Hey — are you there?"),
    Message({ align: "end" }, "Yes, writing the reply now."),
  ]),
]);`,
    },
  ],
  props: [
    { name: "typing", type: "boolean | string | (() => …)", description: "Typing row under the message list: true shows the bouncing dots (Spinner typing variant), a string shows dots + that text." },
    { name: "threshold", type: "number | (() => number)", default: "64", description: "Distance (px) from the bottom that still counts as pinned to the latest message." },
    { name: "Chat children", type: "Child | Child[]", description: "Message list — usually a reactive function child over your messages signal." },
  ],
};