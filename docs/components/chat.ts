import type { ComponentPage } from "../page.ts";

export const chatPage: ComponentPage = {
  id: "chat",
  title: "Chat",
  description:
    "A complete, controlled conversation component: optional header, message list with day separators and same-author grouping, stick-to-bottom scrolling with a jump-to-latest button and unread counter, typing row, and a composer with attachments and emoji. Pass `items` and update them from `onSend`; Chat never mutates the list itself.",
  demos: [
    {
      id: "conversation",
      label: "Live conversation",
      code: `// Controlled chat: Chat renders items and calls onSend with the draft; the
// parent appends the message. Returning a Promise keeps an optimistic pending
// bubble visible until it settles (reject to mark it failed with a retry).
const items = signal([
  { id: "1", author: "ana", createdAt: new Date(Date.now() - 60000), content: "Did you deploy?" },
  { id: "2", author: "you", createdAt: new Date(Date.now() - 30000), content: "The **build** is green.", status: "read" },
]);
const typing = signal(false);
let seq = 2;

const send = async ({ text }) => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  seq++;
  items([...items(), { id: String(seq), author: "you", createdAt: new Date(), content: text, status: "read" }]);
  typing(true);
  setTimeout(() => {
    seq++;
    items([...items(), { id: String(seq), author: "ana", createdAt: new Date(), content: "Got it — checking now." }]);
    typing(false);
  }, 900);
};

return Chat({
  style: "height:22rem; max-width:26rem;",
  items,
  me: "you",
  header: { avatar: { alt: "Ana", size: "sm" }, title: "Ana", subtitle: "Online" },
  typing,
  format: "markdown",
  onSend: send,
});`,
    },
    {
      id: "readonly",
      label: "Header & transcript",
      code: `// editable: false hides the composer for a read-only transcript. Day
// separators come from createdAt; consecutive messages by the same author are
// grouped (avatar only on the first one). A custom node replaces the header.
return Chat({
  style: "height:22rem; max-width:30rem;",
  editable: false,
  me: "you",
  header: div({ style: "display:flex; align-items:center; gap:.5rem; padding:.6rem .75rem; border-bottom:1px solid var(--border);" }, [
    span("💬"),
    strong("Release thread"),
  ]),
  items: [
    {
      id: "1",
      author: "ana",
      createdAt: new Date(Date.now() - 86400000),
      content: "Shipped **v2.1** yesterday — *release notes* in the thread.",
    },
    {
      id: "2",
      author: "ana",
      createdAt: new Date(Date.now() - 86000000),
      content: "Next: review the [changelog](https://example.com/changelog).",
    },
    {
      id: "3",
      author: "you",
      createdAt: new Date(Date.now() - 3600000),
      status: "read",
      content: "Looks good ✓",
    },
  ],
});`,
    },
    {
      id: "composer",
      label: "Composer options",
      code: `// attachments adds the file picker (files are passed to onSend); emoji adds
// the picker. Enter sends, Shift+Enter inserts a newline; the textarea grows
// up to 10rem. The draft is cleared once accepted by onSend.
const items = signal([]);
let seq = 0;
return Chat({
  style: "height:20rem; max-width:26rem;",
  items,
  me: "you",
  attachments: true,
  emoji: true,
  placeholder: "Write something…",
  onSend: ({ text, files }) => {
    const labels = (files ?? []).map((f) => f.name).join(", ");
    const content = [text, labels && \`📎 \${labels}\`].filter(Boolean).join("\\n");
    if (!content) return;
    seq++;
    items([...items(), { id: String(seq), author: "you", createdAt: new Date(), content }]);
  },
});`,
    },
  ],
  props: [
    { name: "items", type: "ChatItem[] | (() => ChatItem[])", description: "Controlled conversation. Chat never mutates it; append the sent message yourself from onSend. Each item extends MessageItem with id, author and createdAt." },
    { name: "me", type: "string | (() => string)", description: "Id of the current user. Items whose author matches me align to the end and use the default own-message style." },
    { name: "header", type: "ChatHeader | Child", description: "Optional header bar. ChatHeader = { avatar?, title?, subtitle?, actions? }; any node gives a fully custom bar." },
    { name: "typing", type: "boolean | string | (() => …)", description: "Typing row under the message list: true shows the bouncing dots, a string shows dots + that text." },
    { name: "threshold", type: "number | (() => number)", default: "64", description: "Distance (px) from the bottom that still counts as pinned to the latest message." },
    { name: "format", type: '"plain" | "markdown"', default: '"plain"', description: "How string message content is rendered." },
    { name: "placeholder", type: "string | (() => string)", default: 't("sp.typeMessage")', description: "Composer placeholder." },
    { name: "editable", type: "boolean | (() => boolean)", default: "true", description: "Render the composer. false = read-only transcript." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disable composer controls while keeping them visible." },
    { name: "showDaySeparators", type: "boolean | (() => boolean)", default: "true", description: "Group messages by day using createdAt." },
    { name: "showAvatars", type: "boolean | (() => boolean)", default: "true", description: "Show the avatar derived from avatar/author (hidden on grouped continuations)." },
    { name: "attachments", type: "boolean | (() => boolean)", default: "false", description: "Show the attachment button; selected files are passed to onSend." },
    { name: "emoji", type: "boolean | (() => boolean)", default: "false", description: "Show the emoji picker button in the composer." },
    { name: "maxLength", type: "number", description: "Maximum composer length in characters." },
    { name: "ChatItem", type: "MessageItem & { id, author?, createdAt? }", description: "Message data: id (required), author (sender id, compared with me), createdAt (day separators + default time), plus every MessageItem field: align, avatar, header, time, variant, reactions, status, footer, content, image, file." },
  ],
  events: [
    { name: "onSend", type: "(draft: { text: string; files?: File[] }) => void | Promise<void>", description: "Called when the user submits the composer. A returned Promise keeps the pending bubble visible; rejection shows a retry action." },
    { name: "onTyping", type: "(typing: boolean) => void", description: "Called when the draft transitions between empty and non-empty (and on send/blur)." },
  ],
};
