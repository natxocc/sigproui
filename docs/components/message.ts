import type { ComponentPage } from "../page.ts";

export const messagePage: ComponentPage = {
  id: "message",
  title: "Message",
  isModified: true,
  description:
    "The conversation block, always driven by an items list: one entry per message (avatar, header, timestamp, variant, reactions, delivery ticks, footer, media and attachments). A single message is just items with one entry; mutating the array re-renders the stack. Use format: \"markdown\" for lightweight Markdown strings, or Chat for a complete controlled conversation with header, composer and scrolling.",
  demos: [
    {
      id: "conversation",
      label: "Conversation",
      code: `// Everything a Message item can carry, in one list: incoming message with
// header/reactions, outgoing one with delivery ticks and footer actions, a
// photo message (media-only bubbles collapse their padding) and an attachment.
return Message({
  items: [
    {
      align: "start",
      avatar: { alt: "Rocío", size: "sm" },
      header: "Rocío",
      time: "10:24",
      variant: "secondary",
      reactions: span("👍 2"),
      content: "Have you checked the log? Yesterday the deploy failed.",
    },
    {
      align: "end",
      avatar: { alt: "You", size: "sm" },
      header: "You",
      time: "10:25",
      status: "read",
      footer: [Button({ variant: "ghost", size: "sm" }, "Copy")],
      content: "Yes, I just pushed the changes. Try again.",
    },
    {
      align: "start",
      avatar: { text: "AN", size: "sm" },
      header: "Ana",
      time: "10:26",
      file: [{ name: "deploy-log.txt", size: 48213, href: "#" }],
      content: "Attached the log — the failure starts at line 42.",
    },
  ],
});`,
    },
    {
      id: "media",
      label: "Media & attachments",
      code: `// image renders a rounded media block inside the bubble; a media-only message
// collapses the padding so the photo fills the pill (Telegram-style). file[]
// stacks attachment chips (name + humanized size) above the text.
// The demo photo is generated on a canvas: sigpro only allows raster data:
// URIs (png/jpeg/…) on img src, not svg+xml — and this keeps it offline-safe.
const png = (() => {
  const c = document.createElement("canvas");
  c.width = 320; c.height = 180;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 320, 180);
  g.addColorStop(0, "#6366f1"); g.addColorStop(1, "#ec4899");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180);
  ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(250, 45, 24, 0, Math.PI * 2); ctx.fill();
  return c.toDataURL("image/png");
})();

return Message({
  items: [
    { align: "start", avatar: { text: "AN", size: "sm" }, image: png, content: "Sunset from the office 🌇 — caption below the photo." },
    { align: "end", variant: "tinted", image: { src: png, alt: "photo" } },
    { align: "start", avatar: { text: "AN", size: "sm" }, file: [
      { name: "quarterly-report.pdf", size: 1_240_000 },
      { name: "budget.xlsx", size: 84_500, href: "#" },
    ], content: "Both attached." },
  ],
});`,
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
  variants.map((variant) => Message({ items: [{ variant, content: variant }] })),
);`,
    },
    {
      id: "dynamic",
      label: "Dynamic list",
      code: `// items is just data: push/splice/replace the array and the stack re-renders.
// Driven by Chat you also get stick-to-bottom scrolling, the jump-to-latest Fab
// with an unread counter, day separators and the typing row.
const msgs = signal([
  { id: "1", author: "ana", content: "First!" },
]);
let n = 1;

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Chat({ style: "height:14rem;", threshold: 48, items: msgs, me: "you", editable: false }),
  div({ class: "flex gap-2" }, [
    Button({ size: "sm", onclick: () => { n++; msgs([...msgs(), { id: String(n + 1), author: "you", status: "sent", content: \`Message #\${n}\` }]); } }, "Add"),
    Button({ size: "sm", variant: "outline", onclick: () => msgs(msgs().slice(0, -1)) }, "Remove last"),
  ]),
]);`,
    },
  ],
  props: [
    {
      name: "format",
      type: '"plain" | "markdown"',
      default: '"plain"',
      description: "Render string content as plain text or as the lightweight Markdown subset (bold, italic, strikethrough, code, links, lists, quotes).",
    },
    {
      name: "items",
      type: "MessageItem[] | (() => MessageItem[])",
      description:
        "The conversation: one entry per message. Always a list — a single message is items with one entry. Mutating the array (push/splice/replace) re-renders the stack; every field below accepts reactive values.",
      of: [
        { name: "align", type: '"start" | "end"', default: '"start"', description: "Side of the conversation." },
        { name: "avatar", type: "AvatarProps | Child", description: "Avatar data or a custom node shown beside the message, anchored to the bubble's lower edge." },
        { name: "header", type: "Child", description: "Header content above the bubble, typically the sender name." },
        { name: "time", type: "Child", description: "Timestamp shown beside the header with its own quieter style (lighter weight, tabular numerals)." },
        { name: "variant", type: "MessageVariant", default: '"default"', description: "Visual variant of the message surface." },
        { name: "reactions", type: "Child | Child[]", description: "Reaction chips anchored to the bubble border." },
        { name: "status", type: '"sent" | "delivered" | "read" | "partial"', description: "WhatsApp-style delivery ticks in the footer row: ✓ sent, ✓✓ grey delivered, ✓✓ blue read; \"partial\" (group chats where only some members have read it) shows one grey tick plus one blue tick." },
        { name: "footer", type: "Child | Child[]", description: "Extra footer content (actions, notes), aligned with the bubble's edge below it." },
        { name: "content", type: "Child | Child[]", description: "Message body rendered inside the bubble: text and/or any nodes." },
        { name: "image", type: 'string | { src, alt? }', description: "Rounded media block inside the bubble. A media-only message collapses the bubble padding so the photo fills the pill. src accepts http(s)/blob URLs and raster data: URIs (png/jpeg/…); sigpro sanitizes URL attributes, so svg+xml data URIs are rejected." },
        {
          name: "file",
          type: "FileItem | FileItem[]",
          description: "Attachment chips stacked inside the bubble, above the content. `MessageFile` is an alias of `FileItem`.",
          of: [
            { name: "name", type: "string", description: "File name shown on the chip." },
            { name: "size", type: "number", description: "Byte count, humanized on the chip (KB/MB/…)." },
            { name: "mime", type: "string", description: "MIME type (informational)." },
            { name: "href", type: "string", description: "When present, the chip renders as a download link." },
          ],
        },
      ],
    },
  ],
};
