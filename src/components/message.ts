import { effect, h } from "sigpro";
import { readProp, propGetter } from "../core/props.ts";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { FileChip } from "./_file-chip.ts";
import type { FileItem } from "./_file-chip.ts";
import { Markdown } from "./markdown.ts";
import { Spinner } from "./spinner.ts";
import { t } from "../lang/index.ts";

export type MessageAlign = "start" | "end";
/** How string message content is rendered. "plain" keeps text as-is;
 * "markdown" renders the lightweight Markdown subset (bold, italic, code,
 * links, lists…). */
export type MessageFormat = "plain" | "markdown";
/** Entry kind inside the conversation list: a regular bubble, a centered
 * system note, or a labelled divider (dates, unread markers…). */
export type MessageKind = "message" | "system" | "divider";
/** Position of a message inside a consecutive same-author group. */
export type MessageGroupPosition = "single" | "first" | "middle" | "last";
/** WhatsApp-style delivery ticks: one tick (sent), two grey ticks (delivered),
 * two blue ticks (read), clock (sending), retry icon (failed). "partial" is the
 * group-chat state where only some members have read it: one grey tick plus one
 * blue tick. */
export type MessageStatus =
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "partial"
  | "failed";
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

/** Rounded media block inside the bubble (photo message). */
export type MessageImage = string | { src: string; alt?: string };
export type MessageImageInput = MessageImage;

/** Structured reaction chip; plain `Child` reactions keep working too. */
export interface MessageReaction {
  emoji: Child;
  count?: PropValue<number>;
  active?: PropValue<boolean>;
  onClick?: () => void;
  /** Optional native tooltip / accessible hint (who reacted, for example). */
  title?: PropValue<string>;
}

/** Quoted message shown inside a bubble (reply/answer). */
export interface MessageReply {
  author?: Child;
  content?: Child;
  onClick?: () => void;
}

/** Link preview card rendered inside the bubble above the content. */
export interface MessageLinkPreview {
  url: string;
  title?: Child;
  description?: Child;
  siteName?: Child;
  image?: string;
}

/** One message of the conversation. Every field accepts reactive values. */
export interface MessageItem {
  /** Stable identifier exposed as `data-message-id` on the rendered node. */
  id?: PropValue<string>;
  /** Entry kind. Regular messages render a bubble; "system" renders a centered
   * pill and "divider" a labelled rule. Default "message". */
  kind?: PropValue<MessageKind>;
  /** Side of the conversation. Default "start". */
  align?: PropValue<MessageAlign>;
  /** Sender key used to group consecutive messages from the same author
   * (only the first item shows avatar/header). */
  authorId?: PropValue<string>;
  /** Force showing or hiding the avatar (overrides automatic grouping). */
  showAvatar?: PropValue<boolean>;
  /** Force showing or hiding the header row, including time and edited mark. */
  showHeader?: PropValue<boolean>;
  /** Avatar data (`AvatarProps`) or a node shown beside the message. */
  avatar?: AvatarProps | Child;
  /** Header text: sender name, edited info, etc. */
  header?: Child;
  /** Timestamp shown beside the header, styled distinctly from it. */
  time?: Child;
  /** Visual variant of the message surface. */
  variant?: PropValue<MessageVariant>;
  /** Reaction chips anchored to the bubble. Accepts ready-made children or
   * structured `{ emoji, count, active, onClick }` entries. */
  reactions?: MessageReaction | Child | Array<MessageReaction | Child>;
  /** Delivery status shown in the footer row. */
  status?: PropValue<MessageStatus>;
  /** Called when the user clicks a "failed" status tick to retry. */
  onRetry?: () => void;
  /** Show an "edited" marker beside the header; pass a string for custom text. */
  edited?: PropValue<boolean | string>;
  /** Render the message as deleted; pass a string for custom placeholder text. */
  deleted?: PropValue<boolean | string>;
  /** Show a typing bubble instead of the message content. */
  typing?: PropValue<boolean>;
  /** Append a blinking cursor while the content is streaming. */
  streaming?: PropValue<boolean>;
  /** Highlight the bubble (mentions, search hits, pinned jump). */
  highlighted?: PropValue<boolean>;
  /** Hover/focus toolbar rendered next to the bubble (usually small buttons). */
  actions?: Child | Child[];
  /** Footer status or actions below the bubble, aligned with its edge. */
  footer?: Child | Child[];
  /** Quoted/replied message rendered above the content. */
  reply?: MessageReply;
  /** Message body: text and/or any nodes rendered inside the bubble. */
  content?: Child | Child[];
  /** Rounded media block inside the bubble; pass an array to render a gallery. */
  image?: MessageImageInput | MessageImageInput[];
  /** Link preview card above the content. */
  linkPreview?: MessageLinkPreview;
  /** Attachment chips stacked inside the bubble, above the content. */
  file?: MessageFile | MessageFile[];
}

export interface MessageProps {
  /** The conversation: one item per message. Always a list — a single message
   * is `items: [ … ]`. Mutating the array (push/splice) re-renders the stack. */
  items?: PropValue<MessageItem[]>;
  /** How string `content` is rendered: "plain" (default) or "markdown". */
  format?: PropValue<MessageFormat>;
  /** Announce new messages to assistive tech (`role="log"` + `aria-live`). */
  live?: PropValue<boolean>;
  /** Keep the scroll container pinned to the newest item as items change. */
  autoScroll?: PropValue<boolean>;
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

const messageHeader = (children: Child[]): Element =>
  h("div", { class: "sp-message-header" }, children);

const messageFooter = (children: Child[]): Element =>
  h("div", { class: "sp-message-footer" }, children);

/** Compute consecutive same-author groups. Returns one position per item:
 * "first"/"middle"/"last" for grouped bubbles, "single" otherwise. Only
 * regular messages with a non-empty `authorId` and matching `align` group;
 * system notes and dividers always break a group. */
export function messageGroupPositions(items: MessageItem[]): MessageGroupPosition[] {
  const keys = items.map((item) => {
    if (readProp(item.kind, "message") !== "message") return null;
    const id = readProp(item.authorId);
    if (id == null || id === "") return null;
    return `${readProp(item.align, "start")}\u0000${id}`;
  });
  return keys.map((key, i) => {
    const before = i > 0 && key !== null && keys[i - 1] === key;
    const after = i < keys.length - 1 && key !== null && keys[i + 1] === key;
    if (before && after) return "middle";
    if (after) return "first";
    if (before) return "last";
    return "single";
  });
}

/** WhatsApp-style delivery ticks drawn as inline SVG: ✓ sent, ✓✓ delivered
 * (grey), ✓✓ read (blue), clock while sending and a retry badge on failure.
 * Strokes use currentColor, so the CSS color drives them. */
const CHECK_PATH = "M1.5 7 L5 10.5 L12.5 2";

const statusSvg = (status: MessageStatus): Element => {
  if (status === "sending") {
    return h(
      "svg",
      { viewBox: "0 0 14 12", "aria-hidden": "true" },
      [
        h("circle", {
          cx: 7,
          cy: 6,
          r: 4.5,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": 1.6,
        }),
        h("path", {
          d: "M7 3.6 V6 L8.8 7.2",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": 1.6,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
      ],
    );
  }
  if (status === "failed") {
    return h(
      "svg",
      { viewBox: "0 0 14 12", "aria-hidden": "true" },
      [
        h("circle", {
          cx: 7,
          cy: 6,
          r: 5,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": 1.7,
        }),
        h("path", {
          d: "M7 3.4 V6.4",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": 1.7,
          "stroke-linecap": "round",
        }),
        h("circle", { cx: 7, cy: 8.5, r: 0.9, fill: "currentColor" }),
      ],
    );
  }
  const paths =
    status === "sent"
      ? [CHECK_PATH]
      : [CHECK_PATH, "M6.5 7 L10 10.5 L17.5 2"];
  return h(
    "svg",
    {
      viewBox: status === "sent" ? "0 0 14 12" : "0 0 19 12",
      "aria-hidden": "true",
    },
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
};

const messageStatusTicks = (
  status: PropValue<MessageStatus> | undefined,
  onRetry?: () => void,
): Element | null => {
  if (status == null) return null;
  const get =
    typeof status === "function"
      ? (status as () => MessageStatus)
      : () => status as MessageStatus;
  const label = (): string => {
    const value = get();
    if (value === "failed") return t("sp.retry")();
    if (value === "sending") return t("sp.messageSending")();
    return value;
  };
  const retryable = (): boolean => get() === "failed" && typeof onRetry === "function";
  const triggerRetry = (): void => {
    if (get() === "failed") onRetry?.();
  };
  return h(
    "span",
    {
      class: mergeClass(() =>
        cn(
          "sp-message-status",
          get() === "read" && "sp-message-status--read",
          get() === "partial" && "sp-message-status--partial",
          get() === "failed" && "sp-message-status--failed",
          get() === "sending" && "sp-message-status--sending",
        ),
      ),
      title: label,
      role: () => (retryable() ? "button" : undefined),
      tabindex: () => (retryable() ? "0" : undefined),
      onclick: onRetry
        ? (e: MouseEvent) => {
            if (get() !== "failed") return;
            e.preventDefault();
            triggerRetry();
          }
        : undefined,
      onkeydown: onRetry
        ? (e: KeyboardEvent) => {
            if (get() !== "failed" || (e.key !== "Enter" && e.key !== " ")) return;
            e.preventDefault();
            triggerRetry();
          }
        : undefined,
    },
    () => statusSvg(get()),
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

const normalizeImage = (image: MessageImageInput): { src: string; alt: string } =>
  typeof image === "string" ? { src: image, alt: "" } : { src: image.src, alt: image.alt ?? "" };

/** Rounded media block inside the bubble; arrays render as a compact gallery. */
const messageImage = (
  image: MessageImageInput | MessageImageInput[] | undefined,
): Element | null => {
  if (image == null) return null;
  const list = (Array.isArray(image) ? image : [image]).map(normalizeImage);
  if (list.length === 0) return null;
  if (list.length === 1) {
    const img = list[0]!;
    return h("div", { class: "sp-message-media" }, [
      h("img", { src: img.src, alt: img.alt, loading: "lazy" }),
    ]);
  }
  return h(
    "div",
    { class: "sp-message-gallery", "data-count": String(list.length) },
    list.map((img) =>
      h("div", { class: "sp-message-media" }, [
        h("img", { src: img.src, alt: img.alt, loading: "lazy" }),
      ]),
    ),
  );
};

const messageLinkPreview = (preview: MessageLinkPreview): Element =>
  h(
    "a",
    {
      class: "sp-message-link",
      href: preview.url,
      target: "_blank",
      rel: "noopener noreferrer",
    },
    [
      preview.image
        ? h("div", { class: "sp-message-link-media" }, [
            h("img", { src: preview.image, alt: "", loading: "lazy" }),
          ])
        : null,
      h("span", { class: "sp-message-link-body" }, [
        preview.siteName != null && preview.siteName !== false
          ? h("span", { class: "sp-message-link-site" }, preview.siteName)
          : null,
        preview.title != null && preview.title !== false
          ? h("span", { class: "sp-message-link-title" }, preview.title)
          : null,
        preview.description != null && preview.description !== false
          ? h("span", { class: "sp-message-link-desc" }, preview.description)
          : null,
      ]),
    ],
  );

const isReactionObject = (value: unknown): value is MessageReaction =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  !(typeof Node !== "undefined" && value instanceof Node) &&
  "emoji" in value;

const messageReactionChip = (reaction: MessageReaction): Element => {
  const active = propGetter(reaction.active, false);
  return h(
    "button",
    {
      type: "button",
      class: () => cn("sp-bubble-reaction", active() && "is-active"),
      "aria-pressed": () => (active() ? "true" : "false"),
      title: reaction.title != null ? () => readProp(reaction.title) : undefined,
      onclick: reaction.onClick,
    },
    [
      h("span", { class: "sp-bubble-reaction-emoji" }, reaction.emoji),
      reaction.count != null
        ? h("span", { class: "sp-bubble-reaction-count" }, () => readProp(reaction.count))
        : null,
    ],
  );
};

const messageReactions = (
  reactions: MessageItem["reactions"],
): Element | null => {
  if (reactions == null || reactions === false) return null;
  const values = Array.isArray(reactions) ? reactions : [reactions];
  if (values.length === 0) return null;
  return h(
    "div",
    { class: "sp-bubble-reactions", "data-side": "bottom", "data-align": "end" },
    values.map((reaction) =>
      isReactionObject(reaction) ? messageReactionChip(reaction) : (reaction as Child),
    ),
  );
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
  reactions: MessageItem["reactions"],
  body: Child[],
  photoOnly = false,
): Element => {
  const kind = propGetter(variant, "default");
  const reactionNode = messageReactions(reactions);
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

/** Renders one item of the conversation as a `.sp-message` block. */
export const messageNode = (
  item: MessageItem,
  format: MessageFormat = "plain",
  group: MessageGroupPosition = "single",
): Element => {
  const kind = propGetter(item.kind, "message");
  const rawContent = format === "markdown" ? markdownValue(item.content) : item.content;
  const contentChildren = toArray(rawContent);
  const kindValue = kind();

  if (kindValue === "divider") {
    const label = contentChildren.length > 0 ? contentChildren : toArray(item.time);
    return h(
      "div",
      {
        class: "sp-message sp-message--divider",
        role: "separator",
        "data-group": group,
        "data-kind": kindValue,
        "data-message-id": item.id != null ? () => readProp(item.id) : undefined,
      },
      h("span", { class: "sp-message-divider-label" }, label),
    );
  }

  if (kindValue === "system") {
    const variant = propGetter(item.variant, "default");
    const children: Child[] = [
      ...contentChildren,
      item.time != null && item.time !== false
        ? h("span", { class: "sp-message-time" }, item.time)
        : null,
    ];
    return h(
      "div",
      {
        class: "sp-message sp-message--system",
        "data-group": group,
        "data-kind": kindValue,
        "data-variant": variant,
        "data-message-id": item.id != null ? () => readProp(item.id) : undefined,
      },
      h("div", { class: "sp-message-system" }, children),
    );
  }

  const side = propGetter(item.align, "start");
  const autoHide = group === "middle" || group === "last";
  const showAvatar = readProp(item.showAvatar, !autoHide);
  const showHeader = readProp(item.showHeader, !autoHide);
  const deletedValue = readProp(item.deleted, false);
  const isDeleted = deletedValue !== false && deletedValue != null && deletedValue !== "";
  const typing = !isDeleted && readProp(item.typing, false);
  const streaming = !isDeleted && !typing && readProp(item.streaming, false);
  const highlighted = readProp(item.highlighted, false);

  const avatarNode =
    showAvatar && item.avatar != null && item.avatar !== false
      ? messageAvatar(
          isChildArg(item.avatar)
            ? (item.avatar as Child)
            : Avatar(item.avatar as AvatarProps),
        )
      : null;

  const editedValue = readProp(item.edited, false);
  const hasEdited = editedValue !== false && editedValue != null && editedValue !== "";
  const editedText =
    typeof editedValue === "string" ? editedValue : t("sp.messageEdited");

  const hasHeader =
    showHeader &&
    ((item.header != null && item.header !== false) ||
      (item.time != null && item.time !== false) ||
      hasEdited);
  const headerNode = hasHeader
    ? messageHeader([
        item.header != null && item.header !== false ? item.header : null,
        item.time != null && item.time !== false
          ? h("span", { class: "sp-message-time" }, item.time)
          : null,
        hasEdited ? h("span", { class: "sp-message-edited" }, editedText) : null,
      ])
    : null;

  const deletedContent: Child[] = isDeleted
    ? [
        h(
          "em",
          { class: "sp-message-deleted-text" },
          typeof deletedValue === "string" ? deletedValue : t("sp.messageDeleted"),
        ),
      ]
    : contentChildren;
  const finalContent: Child[] = streaming
    ? [
        ...deletedContent,
        h("span", { class: "sp-message-streaming-cursor", "aria-hidden": "true" }),
      ]
    : deletedContent;

  const imageNode = !isDeleted && !typing ? messageImage(item.image) : null;
  const filesNode = !isDeleted && !typing ? messageFiles(item.file) : null;
  const linkNode =
    !isDeleted && !typing && item.linkPreview
      ? messageLinkPreview(item.linkPreview)
      : null;
  const replyNode =
    !isDeleted && !typing && item.reply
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

  /* Media/attachments are block-level: when present, stack them above the text
     in a column. Text-only messages keep the bubble's natural inline flow. */
  let bodyChildren: Child[];
  if (typing) {
    bodyChildren = [Spinner({ variant: "typing", label: t("sp.typing") })];
  } else if (
    imageNode != null ||
    filesNode != null ||
    replyNode != null ||
    linkNode != null
  ) {
    bodyChildren = [
      h("div", { class: "sp-message-stack" }, [
        ...(replyNode != null ? [replyNode] : []),
        ...(imageNode != null ? [imageNode] : []),
        ...(linkNode != null ? [linkNode] : []),
        ...(filesNode != null ? [filesNode] : []),
        ...finalContent,
      ]),
    ];
  } else {
    bodyChildren = finalContent;
  }

  const photoOnly =
    !typing &&
    imageNode != null &&
    filesNode == null &&
    replyNode == null &&
    linkNode == null &&
    finalContent.length === 0;

  const bubbleNode = typing
    ? h("div", { class: "sp-bubble sp-bubble--typing" }, bodyChildren)
    : bubbleSurface(
        item.variant,
        isDeleted ? undefined : item.reactions,
        bodyChildren,
        photoOnly,
      );

  const statusNode = typing ? null : messageStatusTicks(item.status, item.onRetry);
  const footerChildren: Child[] = [
    ...(statusNode != null ? [statusNode] : []),
    ...(typing ? [] : toArray(item.footer)),
  ];
  const footerNode = footerChildren.length > 0 ? messageFooter(footerChildren) : null;

  const actionChildren = isDeleted || typing ? [] : toArray(item.actions);
  const actionsNode =
    actionChildren.length > 0
      ? h(
          "div",
          {
            class: "sp-message-actions",
            role: "toolbar",
            "aria-label": t("sp.messageActions"),
          },
          actionChildren,
        )
      : null;
  const bubbleRowNode = actionsNode
    ? h("div", { class: "sp-message-bubble-row" }, [bubbleNode, actionsNode])
    : bubbleNode;

  return h(
    "div",
    {
      class: mergeClass(() =>
        cn(
          "sp-message",
          isDeleted && "sp-message--deleted",
          streaming && "sp-message--streaming",
          highlighted && "sp-message--highlighted",
        ),
      ),
      "data-align": side,
      "data-group": group,
      "data-kind": kindValue,
      "data-message-id": item.id != null ? () => readProp(item.id) : undefined,
      "aria-busy": streaming ? "true" : undefined,
    },
    [
      messageContent([
        messageGrid(
          [avatarNode, messageBody([headerNode, bubbleRowNode]), footerNode].filter(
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
 *       { align: "start", authorId: "rocio", avatar: { alt: "Rocío", size: "sm" }, header: "Rocío", time: "10:24", content: "Hola" },
 *       { align: "end", authorId: "me", status: "read", image: "/cat.png", content: "Look at this" },
 *       { kind: "divider", content: "Yesterday" },
 *       { kind: "system", content: "Ana joined the group" },
 *     ],
 *   })
 *
 * A single message is just `items` with one entry. Mutating the array (push,
 * splice, replace) re-renders the stack reactively.
 */
export function Message(props: MessageProps = {}): Element {
  const { items, format, live, autoScroll, class: cls, ...rest } = props as MessageProps;
  const getItems = (): MessageItem[] => {
    const value = readProp(items);
    return Array.isArray(value) ? value : [];
  };
  const isLive = (): boolean => readProp(live, false);
  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-message-group", cls),
      role: () => (isLive() ? "log" : undefined),
      "aria-live": () => (isLive() ? "polite" : undefined),
    },
    () => {
      const fmt = readProp(format, "plain");
      const list = getItems();
      const positions = messageGroupPositions(list);
      return list.map((item, index) => messageNode(item, fmt, positions[index]));
    },
  ) as HTMLElement;

  if (typeof window !== "undefined") {
    let raf = 0;
    const stop = effect(() => {
      getItems();
      if (!readProp(autoScroll, false)) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        root.scrollTop = root.scrollHeight;
      });
    });
    onCleanup(root, () => {
      cancelAnimationFrame(raf);
      stop();
    });
  }
  return root;
}
