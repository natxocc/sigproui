import type { ComponentPage } from "../page.ts";

export const chatPage: ComponentPage = {
  id: "chat",
  title: "Chat",
  description:
    "A complete, controlled conversation component: optional channel sidebar with presence and unread badges, header, day separators and author grouping, reply/quote, read receipts, shared-files panel, drag-and-drop attachments, and a composer with emoji. Pass `items` and update them from `onSend`; Chat never mutates the list.",
  demos: [
    {
      id: "conversation",
      label: "Live conversation",
      code: `// Controlled chat: Chat renders items and calls onSend with the draft; the
// parent appends the message. Returning a Promise keeps an optimistic pending
// bubble visible until it settles.
const items = signal([
  { id: "1", author: "ana", createdAt: new Date(Date.now() - 60000), content: "Did you deploy?" },
  { id: "2", author: "you", createdAt: new Date(Date.now() - 30000), content: "The **build** is green.", status: "read" },
]);
const typing = signal(false);
let seq = 2;

const send = async ({ text, replyTo }) => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  seq++;
  items([...items(), { id: String(seq), author: "you", createdAt: new Date(), content: text, status: "read", replyTo }]);
  typing(true);
  setTimeout(() => {
    seq++;
    items([...items(), { id: String(seq), author: "ana", createdAt: new Date(), content: "Got it — checking now." }]);
    typing(false);
  }, 900);
};

return Chat({
  style: "height:24rem; max-width:28rem;",
  items,
  me: "you",
  authors: {
    ana: { name: "Ana", avatar: { alt: "Ana", size: "sm" }, presence: "online" },
    you: { name: "You" },
  },
  header: { avatar: { alt: "Ana", size: "sm", presence: "online" }, title: "Ana", subtitle: "Online" },
  typing,
  format: "markdown",
  attachments: true,
  emoji: true,
  onSend: send,
});`,
    },
    {
      id: "channels",
      label: "Channels & presence",
      code: `// Channels render a sidebar. Selection is controlled; Chat filters items that
// carry channelId and builds the header from the active channel.
const active = signal("design");
const authors = {
  ana: { name: "Ana", avatar: { text: "AN", size: "sm" }, presence: "online" },
  bob: { name: "Bob", avatar: { text: "BO", size: "sm" }, presence: "away", lastSeen: new Date(Date.now() - 15 * 60000) },
  you: { name: "You", avatar: { text: "ME", size: "sm" } },
};
const channels = signal([
  { id: "design", kind: "group", name: "Design", description: "Ana: New mockups", time: "10:24", unread: 2 },
  { id: "dm-bob", kind: "dm", author: "bob", description: "See you tomorrow", time: "Yesterday" },
]);
const items = signal([
  { id: "m1", channelId: "design", author: "ana", createdAt: new Date(Date.now() - 3600000), content: "New **mockups** are ready." },
  { id: "m2", channelId: "design", author: "you", createdAt: new Date(Date.now() - 3500000), content: "Looks great!", status: "read", readBy: ["ana"] },
  { id: "m3", channelId: "dm-bob", author: "bob", createdAt: new Date(Date.now() - 86400000), content: "See you tomorrow" },
]);

return Chat({
  style: "height:24rem; max-width:46rem;",
  channels,
  activeChannel: active,
  onSelectChannel: (id) => active(id),
  onMarkRead: (id) => { channels(channels().map((c) => c.id === id ? { ...c, unread: 0 } : c)); },
  items,
  me: "you",
  authors,
  format: "markdown",
  onSend: ({ text, replyTo }) => {
    const id = "m" + (items().length + 1);
    items([...items(), { id, channelId: active(), author: "you", createdAt: new Date(), content: text, status: "sent", replyTo }]);
  },
});`,
    },
    {
      id: "readonly",
      label: "Read-only & shared files",
      code: `// editable: false hides the composer. Messages with image/file are collected
// in the shared-files panel (toggle in the header).
return Chat({
  style: "height:24rem; max-width:30rem;",
  editable: false,
  me: "you",
  header: { title: "Release thread", subtitle: "3 messages" },
  sharedFiles: true,
  items: [
    {
      id: "1",
      author: "ana",
      createdAt: new Date(Date.now() - 86400000),
      content: "Shipped **v2.1** yesterday.",
      file: { name: "release-notes.pdf", size: 245760, type: "application/pdf" },
    },
    {
      id: "2",
      author: "ana",
      createdAt: new Date(Date.now() - 86000000),
      content: "Screenshot:",
      image: { src: "https://picsum.photos/seed/sigpro-chat/640/360", alt: "Preview" },
    },
    {
      id: "3",
      author: "you",
      createdAt: new Date(Date.now() - 3600000),
      status: "read",
      content: "Looks good ✓",
      replyTo: "1",
    },
  ],
});`,
    },
  ],
  props: [
    { name: "items", type: "ChatItem[] | (() => ChatItem[])", description: "Controlled conversation. Chat never mutates it; append sent messages from onSend. ChatItem extends MessageItem with id, author, createdAt, channelId, readBy, replyTo." },
    { name: "me", type: "string | (() => string)", description: "Current user id. Own messages align to the end and use the own-message style." },
    { name: "authors", type: "Record<string, ChatAuthor> | (() => …)", description: "Author registry: name, avatar, presence (online/away/offline), lastSeen. Resolves message avatars/names and channel presence." },
    { name: "channels", type: "ChatChannel[] | (() => ChatChannel[])", description: "Conversation list rendered as a left sidebar. Each channel has id, kind, name/author, avatar, presence, lastSeen, description, time, unread, muted." },
    { name: "activeChannel", type: "string | null | (() => …)", description: "Selected channel id (controlled). When items carry channelId, the list is filtered to the active channel." },
    { name: "header", type: "ChatHeader | Child", description: "Header bar. A { avatar, title, subtitle, actions } object or a custom node. When channels are used and no header is given, Chat builds one from the active channel." },
    { name: "typing", type: "boolean | string | (() => …)", description: "Typing indicator row: true shows dots, a string shows dots + text." },
    { name: "format", type: '"plain" | "markdown"', default: '"plain"', description: "How string message content is rendered." },
    { name: "editable", type: "boolean | (() => boolean)", default: "true", description: "Render the composer. false = read-only transcript." },
    { name: "attachments", type: "boolean | (() => boolean)", default: "false", description: "Enable attachment button and drag-and-drop files into the composer." },
    { name: "emoji", type: "boolean | (() => boolean)", default: "false", description: "Show the emoji picker button." },
    { name: "sharedFiles", type: "boolean | (() => boolean)", default: "true", description: "Show the shared files/media panel toggle in the header." },
    { name: "showDaySeparators", type: "boolean | (() => boolean)", default: "true", description: "Group messages by day using createdAt." },
  ],
  events: [
    { name: "onSend", type: "(draft: { text: string; files?: File[]; replyTo?: string }) => void | Promise<void>", description: "Called when the user submits. A returned Promise keeps the pending bubble visible; rejection shows retry." },
    { name: "onSelectChannel", type: "(id: string) => void", description: "Called when a channel is selected in the sidebar." },
    { name: "onMarkRead", type: "(channelId?: string) => void", description: "Called when the active conversation should be marked as read (channel selected / user at bottom)." },
    { name: "onTyping", type: "(typing: boolean) => void", description: "Called when the draft transitions between empty and non-empty." },
  ],
};
