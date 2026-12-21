import { h } from "@natxocc/sigpro";
import { readProp, propGetter } from "../core/props.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { FileChip } from "./_file-chip.ts";
import type { FileItem } from "./_file-chip.ts";
import { Markdown } from "./markdown.ts";

export type MessageAlign = "start" | "end";
/** How string message content is rendered. "plain" keeps text as-is;
 * "markdown" renders the lightweight Markdown subset (bold, italic, code,
 * links, lists…). */
export type MessageFormat = "plain" | "markdown";
/** WhatsApp-style delivery ticks: one tick (sent), two grey ticks (delivered),
 * two blue ticks (read). "partial" is the group-chat state where only some
 * members have read it: one grey tick plus one blue tick. */
export type MessageStatus = "sent" | "delivered" | "read" | "partial";
/** Visual variant of the message surface. */
export type MessageVariant =
  | "default"
  | "secondary"
  | "muted"
  | "tinted"
  | "outline"
  | "ghost"
  | "info"
  | "success"
  | "warning"
  | "error";

/** An attachment chip rendered inside the bubble (name + formatted size). */
export type MessageFile = FileItem;
export type { FileItem };

/** One message of the conversation. Every field accepts reactive values. */
/** Quoted message shown inside a bubble (reply/answer). */
export interface MessageReply {
  author?: Child;
  content?: Child;
  onClick?: () => void;
}

export interface MessageItem {
  /** Side of the conversation. Default "start". */
  align?: PropValue<MessageAlign>;
  /** Avatar data (`AvatarProps`) or a node shown beside the message. */
  avatar?: AvatarProps | Child;
  /** Header text: sender name, edited info, etc. */
  header?: Child;
  /** Timestamp shown beside the header, styled distinctly from it. */
  time?: Child;
  /** Visual variant of the message surface. */
  variant?: PropValue<MessageVariant>;
  /** Reaction chips anchored to the bubble. */
  reactions?: Child | Child[];
  /** WhatsApp-style delivery ticks shown in the footer row. */
  status?: PropValue<MessageStatus>;
  /** Footer status or actions below the bubble, aligned with its edge. */
  footer?: Child | Child[];
  /** Quoted/replied message rendered above the content. */
  reply?: MessageReply;
  /** Message body: text and/or any nodes rendered inside the bubble. */
  content?: Child | Child[];
  /** Rounded media block inside the bubble (photo message). */
  image?: string | { src: string; alt?: string };
  /** Attachment chips stacked inside the bubble, above the content. */
  file?: MessageFile | MessageFile[];
}

export interface MessageProps {
  /** The conversation: one item per message. Always a list — a single message
   * is `items: [ … ]`. Mutating the array (push/splice) re-renders the stack. */
  items?: PropValue<MessageItem[]>;
  /** How string `content` is rendered: "plain" (default) or "markdown". */
  format?: PropValue<MessageFormat>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const messageAvatar = (children: Child): Element =>
  h("div", { class: "sp-message-avatar" }, children);

/** Grid wrapper: avatar and the header/bubble column share row 1 (bottom-aligned,
 * so the avatar sits at the bubble's lower tip), while the footer occupies row 2
 * under the bubble's own column — never beside the avatar. */
const messageGrid = (children: Child[]): Element =>
  h("div", { class: "sp-message-grid" }, children);

const messageBody = (children: Child[]): Element =>
  h("div", { class: "sp-message-body" }, children);

const messageContent = (children: Child[]): Element =>
  h("div", { class: "sp-message-content" }, children);

const messageHeader = (children: Child): Element =>
  h("div", { class: "sp-message-header" }, children);

const messageFooter = (children: Child): Element =>
  h("div", { class: "sp-message-footer" }, children);

/** WhatsApp-style delivery ticks drawn as inline SVG: ✓ sent, ✓✓ delivered
 * (grey), ✓✓ read (blue). Strokes use currentColor, so the CSS color drives
 * them and they stay crisp at any size. */
const CHECK_PATH = "M1.5 7 L5 10.5 L12.5 2";
const messageStatusTicks = (status: PropValue<MessageStatus> | undefined): Element | null => {
  if (status == null) return null;
  const get = typeof status === "function" ? (status as () => MessageStatus) : () => status as MessageStatus;
  return h(
    "span",
    {
      class: mergeClass(() =>
        cn(
          "sp-message-status",
          get() === "read" && "sp-message-status--read",
          get() === "partial" && "sp-message-status--partial",
        ),
      ),
      title: get,
    },
    () => {
      const paths = get() === "sent" ? [CHECK_PATH] : [CHECK_PATH, "M6.5 7 L10 10.5 L17.5 2"];
      return h(
        "svg",
        { viewBox: get() === "sent" ? "0 0 14 12" : "0 0 19 12", "aria-hidden": "true" },
        paths.map((d) =>
          h("path", {
            d,
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2.2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          }),
        ),
      );
    },
  );
};

/** Attachment chips stacked inside the bubble, above the content. */
const messageFiles = (file: MessageFile | MessageFile[] | undefined): Element | null => {
  if (file == null) return null;
  const files = Array.isArray(file) ? file : [file];
  if (files.length === 0) return null;
  return h(
    "div",
    { class: "sp-message-files" },
    files.map((f) => FileChip({ file: f, variant: "chip" })),
  );
};

/** Rounded media block inside the bubble (photo message). */
const messageImage = (image: string | { src: string; alt?: string } | undefined): Element | null => {
  if (image == null) return null;
  const img = typeof image === "string" ? { src: image, alt: "" } : image;
  return h("div", { class: "sp-message-media" }, [
    h("img", { src: img.src, alt: img.alt ?? "", loading: "lazy" }),
  ]);
};

const toArray = (value: Child | Child[] | undefined): Child[] =>
  value == null || value === false ? [] : Array.isArray(value) ? value : [value];

/** Converts string children to Markdown nodes while keeping non-strings and
 * reactive getters intact. */
const markdownValue = (value: Child | Child[]): Child | Child[] => {
  if (typeof value === "string") return Markdown({ content: value });
  if (Array.isArray(value)) return value.map((v) => markdownValue(v));
  if (typeof value === "function") return () => markdownValue(value() as Child | Child[]);
  return value;
};

/** The visible pill surface of a message, with optional reaction chips. */
const bubbleSurface = (
  variant: PropValue<MessageVariant> | undefined,
  reactions: Child | Child[] | undefined,
  body: Child[],
  photoOnly = false,
): Element => {
  const kind = propGetter(variant, "default");
  const reactionNode =
    reactions != null
      ? h(
          "div",
          { class: "sp-bubble-reactions", "data-side": "bottom", "data-align": "end" },
          reactions,
        )
      : null;
  return h(
    "div",
    {
      class: mergeClass(() =>
        cn(
          "sp-bubble",
          kind() !== "default" && `sp-bubble--${kind()}`,
          photoOnly && "sp-bubble--photo",
        ),
      ),
      "data-variant": kind,
    },
    reactionNode ? [body, reactionNode] : body,
  );
};

/** Renders one item of the conversation as a `.sp-message` block. Shared by
 * Message and Chat (which adds day separators, grouping and pending states). */
export const messageNode = (item: MessageItem, format: MessageFormat = "plain"): Element => {
  const side = propGetter(item.align, "start");
  const avatarNode =
    item.avatar != null && item.avatar !== false
      ? messageAvatar(isChildArg(item.avatar) ? (item.avatar as Child) : Avatar(item.avatar as AvatarProps))
      : null;
  const hasHeader =
    (item.header != null && item.header !== false) || (item.time != null && item.time !== false);
  const headerNode = hasHeader
    ? messageHeader([
        item.header != null && item.header !== false ? item.header : null,
        item.time != null && item.time !== false
          ? h("span", { class: "sp-message-time" }, item.time)
          : null,
      ])
    : null;

  const imageNode = messageImage(item.image);
  const filesNode = messageFiles(item.file);
  const replyNode = item.reply
    ? h(
        "button",
        { type: "button", class: "sp-message-reply", onclick: item.reply.onClick },
        [
          item.reply.author != null && item.reply.author !== false
            ? h("span", { class: "sp-message-reply-author" }, item.reply.author)
            : null,
          item.reply.content != null && item.reply.content !== false
            ? h("span", { class: "sp-message-reply-content" }, item.reply.content)
            : null,
        ],
      )
    : null;
  const contentChildren = toArray(
    format === "markdown" ? (markdownValue(item.content) as Child | Child[]) : item.content,
  );
  /* Media/attachments are block-level: when present, stack them above the text
     in a column. Text-only messages keep the bubble's natural inline flow. */
  let bodyChildren: Child[];
  if (imageNode != null || filesNode != null || replyNode != null) {
    bodyChildren = [
      h(
        "div",
        { class: "sp-message-stack" },
        [
          ...(replyNode != null ? [replyNode] : []),
          ...(imageNode != null ? [imageNode] : []),
          ...(filesNode != null ? [filesNode] : []),
          ...contentChildren,
        ],
      ),
    ];
  } else {
    bodyChildren = contentChildren;
  }
  const photoOnly =
    imageNode != null && filesNode == null && contentChildren.length === 0 && replyNode == null;
  const bubbleNode = bubbleSurface(item.variant, item.reactions, bodyChildren, photoOnly);

  const statusNode = messageStatusTicks(item.status);
  const footerChildren: Child[] = [
    ...(statusNode != null ? [statusNode] : []),
    ...toArray(item.footer),
  ];
  const footerNode = footerChildren.length > 0 ? messageFooter(footerChildren) : null;

  return h(
    "div",
    { class: "sp-message", "data-align": side },
    [
      messageContent([
        messageGrid(
          [avatarNode, messageBody([headerNode, bubbleNode]), footerNode].filter(
            (n): n is Element => n != null,
          ),
        ),
      ]),
    ],
  );
};

/**
 * Message — a conversation rendered from an items list.
 *
 *   Message({
 *     items: [
 *       { align: "start", avatar: { alt: "Rocío", size: "sm" }, header: "Rocío", time: "10:24", content: "Hola" },
 *       { align: "end", status: "read", image: "/cat.png", content: "Look at this" },
 *     ],
 *   })
 *
 * A single message is just `items` with one entry. Mutating the array (push,
 * splice, replace) re-renders the stack reactively.
 */
export function Message(props: MessageProps = {}): Element {
  const { items, format, class: cls, ...rest } = props as MessageProps;
  const getItems = (): MessageItem[] => {
    const value = readProp(items);
    return Array.isArray(value) ? value : [];
  };
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-group", cls) },
    () => {
      const fmt = readProp(format, "plain");
      return getItems().map((item) => messageNode(item, fmt));
    },
  );
}