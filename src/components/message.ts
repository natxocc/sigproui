import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type MessageAlign = "start" | "end";

export interface MessageProps {
  /** Side of the conversation. Default "start". */
  align?: PropValue<MessageAlign>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface MessageSlotProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

/**
 * Message — lays out a single chat message: avatar, header, surface and footer.
 * The visible surface is usually a Bubble:
 *
 *   Message({ align: "end" },
 *     MessageAvatar({}, Avatar({ alt: "Tú" })),
 *     MessageContent({},
 *       MessageHeader({}, "Tú · 10:24"),
 *       Bubble({ variant: "default" }, BubbleContent({}, "Hola")),
 *       MessageFooter({}, "Entregado"),
 *     ),
 *   )
 */
export function Message(props: MessageProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageProps; }
  const { align = "start", class: cls, ...rest } = props as MessageProps;
  const side = asValue(align, "start");

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-message", cls),
      "data-align": side,
    },
    children,
  );
}

/** MessageGroup — stacks consecutive messages from the same conversation. */
export function MessageGroup(props: MessageSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageSlotProps; }
  const { class: cls, ...rest } = props as MessageSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-group", cls) },
    children,
  );
}

/** MessageAvatar — avatar slot aligned to the bottom of the message. */
export function MessageAvatar(props: MessageSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageSlotProps; }
  const { class: cls, ...rest } = props as MessageSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-avatar", cls) },
    children,
  );
}

/** MessageContent — column with the header, bubble and footer. */
export function MessageContent(props: MessageSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageSlotProps; }
  const { class: cls, ...rest } = props as MessageSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-content", cls) },
    children,
  );
}

/** MessageHeader — sender name and metadata above the bubble. */
export function MessageHeader(props: MessageSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageSlotProps; }
  const { class: cls, ...rest } = props as MessageSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-header", cls) },
    children,
  );
}

/** MessageFooter — delivery status or message-level actions below the bubble. */
export function MessageFooter(props: MessageSlotProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as MessageSlotProps; }
  const { class: cls, ...rest } = props as MessageSlotProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-message-footer", cls) },
    children,
  );
}
