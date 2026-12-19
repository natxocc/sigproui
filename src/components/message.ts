import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";

export type MessageAlign = "start" | "end";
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

export interface MessageProps {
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
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface MessageGroupProps {
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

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

/** The visible pill surface of a message, with optional reaction chips. */
const bubbleSurface = (
  variant: PropValue<MessageVariant> | undefined,
  reactions: Child | Child[] | undefined,
  body: Child[],
): Element => {
  const kind = asValue(variant, "default");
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
      class: mergeClass(() => cn("sp-bubble", kind() !== "default" && `sp-bubble--${kind()}`)),
      "data-variant": kind,
    },
    reactionNode ? [body, reactionNode] : body,
  );
};

/**
 * Message — one chat message.
 *
 *   Message({
 *     align: "end",
 *     avatar: { alt: "You", size: "sm" },
 *     header: "You",
 *     time: "10:25",
 *     variant: "default",
 *     reactions: span("👍 2"),
 *     footer: ["Delivered", Button("Copy")],
 *   }, "Hola")
 */
export function Message(props: MessageProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageProps; }
  const {
    align = "start",
    avatar,
    header,
    time,
    variant,
    reactions,
    status,
    footer,
    children: propChildren,
    class: cls,
    ...rest
  } = props as MessageProps;
  const side = asValue(align, "start");
  const body: Child[] =
    children.length > 0
      ? children
      : Array.isArray(propChildren)
        ? propChildren
        : propChildren == null
          ? []
          : [propChildren];

  const avatarNode =
    avatar != null && avatar !== false
      ? messageAvatar(isChildArg(avatar) ? (avatar as Child) : Avatar(avatar as AvatarProps))
      : null;
  const hasHeader = (header != null && header !== false) || (time != null && time !== false);
  const headerNode = hasHeader
    ? messageHeader([
        header != null && header !== false ? header : null,
        time != null && time !== false ? h("span", { class: "sp-message-time" }, time) : null,
      ])
    : null;
  const bubbleNode = bubbleSurface(variant, reactions, body);
  const statusNode = messageStatusTicks(status);
  const footerChildren: Child[] = [
    ...(statusNode != null ? [statusNode] : []),
    ...(Array.isArray(footer) ? footer : footer == null || footer === false ? [] : [footer]),
  ];
  const footerNode =
    footerChildren.length > 0 ? messageFooter(footerChildren) : null;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-message", cls),
      "data-align": side,
    },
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
}

/** MessageGroup — stacks consecutive messages from the same conversation. */
export function MessageGroup(props: MessageGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageGroupProps; }
  const { children: propChildren, class: cls, ...rest } = props as MessageGroupProps;
  const body = children.length > 0 ? children : (propChildren ?? []);
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-group", cls) },
    body,
  );
}
