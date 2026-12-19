import type { ComponentPage } from "../page.ts";

export const chatPage: ComponentPage = {
  id: "chat",
  title: "Chat kit",
  isNew: true,
  description:
    "ChatScroll keeps a message list pinned to the bottom as new content arrives (and counts what you missed while reading history); TypingIndicator shows the classic bouncing dots. Compose them with Message/Bubble for full conversations.",
  demos: [
    {
      id: "conversation",
      label: "Live conversation",
      code: `const msgs = signal(["Did you deploy?", "The build is green."]);
const count = signal(0);

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  ChatScroll({ style: "height:16rem;", threshold: 48 },
    () => msgs().map((m, i) =>
      Message({ align: i % 2 === 0 ? "start" : "end", variant: i % 2 === 0 ? "secondary" : undefined }, m),
    ),
  ),
  TypingIndicator("Ana is typing…"),
  div({ class: "flex gap-2" }, [
    Button({ size: "sm", onclick: () => { count(count() + 1); msgs([...msgs(), \`Incoming #\${count()}\`]); } }, "Receive message"),
    Button({ size: "sm", variant: "outline", onclick: () => msgs(msgs().slice(1)) }, "Drop oldest"),
  ]),
  span({ style: "font-size:.75rem;color:var(--muted-foreground);" },
    "Scroll up, then receive messages: the jump button counts them. Stay at the bottom and new ones stick automatically."),
]);`,
    },
    {
      id: "typing",
      label: "TypingIndicator",
      code: `return div({ class: "flex flex-col gap-3 items-start" }, [
  TypingIndicator(),
  TypingIndicator("Ana is typing…"),
  Message({ align: "start", avatar: { text: "A", size: "sm" } }, [
    TypingIndicator("waiting for reply…"),
  ]),
]);`,
    },
  ],
  props: [
    { name: "ChatScroll.threshold", type: "number | (() => number)", default: "64", description: "Distance (px) from the bottom that still counts as pinned to the latest message." },
    { name: "ChatScroll children", type: "Child | Child[]", description: "Message list — usually a reactive function child over your messages signal." },
    { name: "TypingIndicator children", type: "Child | Child[]", description: "Optional label after the dots (\"Ana is typing…\")." },
  ],
};