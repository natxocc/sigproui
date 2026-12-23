import type { ComponentPage } from "../page.ts";

export const messagePage: ComponentPage = {
  id: "message",
  title: "Message",
  description:
    "The conversation block, always driven by an items list: one entry per message (bubble, system note or divider). Items carry avatar/header/time, variants, grouping by author, reactions, delivery ticks (including sending/failed with retry), replies, hover actions, media galleries, link previews, attachments and chat states like typing, streaming, edited or deleted. A single message is just items with one entry; mutating the array re-renders the stack. Use format: \"markdown\" for lightweight Markdown strings.",
  demos: [
    {
      id: "conversation",
      label: "Conversation",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Message } from "sigproui";

// Everything a Message item can carry, in one list: incoming message with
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
      reply: { author: "Rocío", content: "Have you checked the log?" },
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
      id: "grouping",
      label: "Grouping & system notes",
      code: `// import { Message } from "sigproui";

// authorId groups consecutive messages from the same sender/align: only the
// first shows avatar/header and the bubbles sit closer. kind "system" renders
// a centered pill and "divider" a labelled rule (perfect for date separators).
return Message({
  items: [
    { kind: "divider", content: "Today" },
    {
      align: "start",
      authorId: "rocio",
      avatar: { text: "R", size: "sm" },
      header: "Rocío",
      time: "10:24",
      variant: "secondary",
      content: "Have you checked the log?",
    },
    { align: "start", authorId: "rocio", variant: "secondary", content: "The deploy failed again." },
    { align: "start", authorId: "rocio", variant: "secondary", content: "Line 42, every time." },
    {
      align: "end",
      authorId: "me",
      avatar: { alt: "You", size: "sm" },
      header: "You",
      time: "10:25",
      status: "read",
      content: "On it — give me 5 minutes.",
    },
    { align: "end", authorId: "me", status: "delivered", content: "Rolling back now." },
    { kind: "system", content: "Rocío pinned a message" },
  ],
});`,
    },
    {
      id: "states",
      label: "Chat states",
      code: `// import { signal } from "sigpro";
// import { Message } from "sigproui";

// sending/failed ticks (failed + onRetry retries on click), typing bubbles,
// streaming cursor, edited marker, highlighted mention and deleted bubble.
const failed = signal(true);

return Message({
  live: true,
  items: [
    {
      align: "end",
      content: "Pushing the fix…",
      status: () => (failed() ? "failed" : "read"),
      onRetry: () => failed(false),
    },
    { align: "end", content: "Uploading the diagnostics…", status: "sending" },
    { align: "start", avatar: { text: "AI", size: "sm" }, header: "Assistant", typing: true },
    {
      align: "start",
      avatar: { text: "AI", size: "sm" },
      header: "Assistant",
      streaming: true,
      content: "Let me check the headers",
    },
    {
      align: "start",
      authorId: "ana",
      avatar: { text: "AN", size: "sm" },
      header: "Ana",
      time: "10:26",
      edited: true,
      highlighted: true,
      content: "Actually, line 42 is the culprit.",
    },
    {
      align: "start",
      authorId: "ana",
      deleted: true,
    },
  ],
});`,
    },
    {
      id: "actions",
      label: "Actions & reactions",
      code: `// import { signal } from "sigpro";
// import { Button, Message } from "sigproui";

// Structured reactions render as toggleable chips; actions appear in a small
// toolbar next to the bubble on hover/focus.
const active = signal(false);
const count = signal(2);

return Message({
  items: [
    {
      align: "start",
      avatar: { text: "AN", size: "sm" },
      header: "Ana",
      time: "10:24",
      content: "Great work on the release! 🎉",
      reactions: [
        {
          emoji: "👍",
          count,
          active,
          onClick: () => {
            count(count() + (active() ? -1 : 1));
            active(!active());
          },
        },
        { emoji: "❤️", count: 1 },
      ],
      actions: [
        Button({ variant: "ghost", size: "sm", onclick: () => {} }, "↩"),
        Button({ variant: "ghost", size: "sm", onclick: () => {} }, "⋯"),
      ],
    },
    {
      align: "end",
      avatar: { alt: "You", size: "sm" },
      header: "You",
      time: "10:25",
      status: "read",
      content: "Thanks! The team did the heavy lifting.",
      actions: [Button({ variant: "ghost", size: "sm", onclick: () => {} }, "⋯")],
    },
  ],
});`,
    },
    {
      id: "rich-media",
      label: "Link previews & gallery",
      code: `// import { Message } from "sigproui";

// linkPreview renders a compact card inside the bubble; passing image as an
// array renders a square gallery instead of a single media block.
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
    {
      align: "start",
      avatar: { text: "AN", size: "sm" },
      header: "Ana",
      time: "10:26",
      linkPreview: {
        url: "https://sigpro.example/docs/message",
        siteName: "SigPro Docs",
        title: "Message component",
        description: "Grouping, chat states, actions, media and system notes.",
        image: png,
      },
      content: "Worth a read.",
    },
    {
      align: "end",
      avatar: { alt: "You", size: "sm" },
      header: "You",
      time: "10:27",
      image: [png, png, png],
      content: "Three screenshots of the sunset.",
    },
  ],
});`,
    },
    {
      id: "media",
      label: "Media & attachments",
      code: `// import { Message } from "sigproui";

// image renders a rounded media block inside the bubble; a media-only message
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Message } from "sigproui";

const variants = [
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
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Message } from "sigproui";

// items is just data: push/splice/replace the array and the stack re-renders.
// live announces changes and autoScroll keeps a scrollable Message at the end.
const msgs = signal([
  { align: "start", authorId: "ana", header: "Ana", content: "First!" },
]);
let n = 1;

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Message({ items: msgs, live: true, autoScroll: true, style: "max-height:14rem; overflow-y:auto;" }),
  div({ class: "flex gap-2" }, [
    Button({ size: "sm", onclick: () => { n++; msgs([...msgs(), { align: "end", authorId: "you", header: "You", status: "sent", content: \`Message #\${n}\` }]); } }, "Add"),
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
      name: "live",
      type: "boolean",
      default: "false",
      description: "Adds role=\"log\" and aria-live=\"polite\" so screen readers announce new messages.",
    },
    {
      name: "autoScroll",
      type: "boolean",
      default: "false",
      description: "Keeps the Message element scrolled to its newest item whenever the items array changes (give it a max-height/overflow to make it scrollable).",
    },
    {
      name: "items",
      type: "MessageItem[] | (() => MessageItem[])",
      description:
        "The conversation: one entry per message. Always a list — a single message is items with one entry. Mutating the array (push/splice/replace) re-renders the stack; every field below accepts reactive values.",
      of: [
        { name: "kind", type: '"message" | "system" | "divider"', default: '"message"', description: "Entry type: a regular bubble, a centered system note, or a labelled divider (dates, unread markers)." },
        { name: "align", type: '"start" | "end"', default: '"start"', description: "Side of the conversation." },
        { name: "authorId", type: "string", description: "Sender key for automatic grouping: consecutive regular messages with the same authorId and align form a group; only the first shows avatar/header." },
        { name: "showAvatar", type: "boolean", description: "Force showing/hiding the avatar, overriding automatic grouping." },
        { name: "showHeader", type: "boolean", description: "Force showing/hiding the header row (header, time, edited marker), overriding automatic grouping." },
        { name: "avatar", type: "AvatarProps | Child", description: "Avatar data or a custom node shown beside the message, anchored to the bubble's lower edge." },
        { name: "header", type: "Child", description: "Header content above the bubble, typically the sender name." },
        { name: "time", type: "Child", description: "Timestamp shown beside the header with its own quieter style (lighter weight, tabular numerals)." },
        { name: "variant", type: "MessageVariant", default: '"default"', description: "Visual variant of the message surface (also tints system notes with info/success/warning/error)." },
        { name: "edited", type: "boolean | string", description: "Shows an \"edited\" marker beside the header; a string overrides the label." },
        { name: "deleted", type: "boolean | string", description: "Renders the message as deleted (muted italic bubble, hides media/actions/reactions); a string overrides the placeholder." },
        { name: "typing", type: "boolean", description: "Renders an animated typing bubble instead of the message content." },
        { name: "streaming", type: "boolean", description: "Appends a blinking cursor to the content and sets aria-busy while text streams in." },
        { name: "highlighted", type: "boolean", description: "Outlines the bubble to mark mentions, search hits or pinned jumps." },
        { name: "reactions", type: "MessageReaction | Child | Array<MessageReaction | Child>", description: "Reaction chips anchored to the bubble. Plain children keep working; { emoji, count?, active?, onClick? } renders interactive toggles." },
        { name: "status", type: '"sending" | "sent" | "delivered" | "read" | "partial" | "failed"', description: "Delivery state in the footer: sending clock, ✓ sent, ✓✓ grey delivered, ✓✓ blue read, partial grey+blue for group chats, failed retry badge." },
        { name: "onRetry", type: "() => void", description: "Called when a failed status tick is clicked or activated with Enter/Space." },
        { name: "actions", type: "Child | Child[]", description: "Hover/focus toolbar rendered next to the bubble (usually small buttons)." },
        { name: "footer", type: "Child | Child[]", description: "Extra footer content (notes, secondary actions), aligned with the bubble's edge below it." },
        {
          name: "reply",
          type: "MessageReply",
          description: "Quoted message rendered above the content.",
          of: [
            { name: "author", type: "Child", description: "Quoted sender label." },
            { name: "content", type: "Child", description: "Quoted snippet." },
            { name: "onClick", type: "() => void", description: "Called when the quote is clicked (jump to original)." },
          ],
        },
        { name: "content", type: "Child | Child[]", description: "Message body rendered inside the bubble: text and/or any nodes." },
        { name: "image", type: 'string | { src, alt? } | Array<string | { src, alt? }>', description: "Rounded media block inside the bubble; pass an array to render a square gallery. A media-only message collapses the bubble padding so the photo fills the pill. src accepts http(s)/blob URLs and raster data: URIs (png/jpeg/…); sigpro sanitizes URL attributes, so svg+xml data URIs are rejected." },
        {
          name: "linkPreview",
          type: "MessageLinkPreview",
          description: "Link preview card rendered inside the bubble above the content.",
          of: [
            { name: "url", type: "string", description: "Destination URL." },
            { name: "title", type: "Child", description: "Card title." },
            { name: "description", type: "Child", description: "Short summary (clamped to two lines)." },
            { name: "siteName", type: "Child", description: "Small site/source label above the title." },
            { name: "image", type: "string", description: "Optional cover image URL." },
          ],
        },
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
