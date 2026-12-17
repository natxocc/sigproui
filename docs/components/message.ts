import { Button, Message, MessageGroup } from "../../src/index.ts";
import { span } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const messagePage: ComponentPage = {
  id: "message",
  title: "Message",
  description:
    "Messages with avatar, name, status, and actions. MessageGroup stacks them and Bubble is the visible surface.",
  examples: [
    {
      title: "Conversation",
      code: `MessageGroup(
  Message({
    align: "start",
    avatar: { alt: "Rocío", size: "sm" },
    header: "Rocío · 10:24",
    variant: "secondary",
    reactions: span("👍 2"),
  }, "Have you checked the log? Yesterday the deploy failed."),

  Message({
    align: "end",
    avatar: { alt: "You", size: "sm" },
    header: "You · 10:25",
    variant: "default",
    footer: [
      "Delivered · Read",
      Button({ variant: "ghost", size: "sm" }, "Copy"),
    ],
  }, "Yes, I just pushed the changes. Try again."),
)`,
      element: MessageGroup(
        {},
        Message(
          {
            align: "start",
            avatar: { alt: "Rocío", size: "sm" },
            header: "Rocío · 10:24",
            variant: "secondary",
            reactions: span("👍 2"),
          },
          "Have you checked the log? Yesterday the deploy failed.",
        ),
        Message(
          {
            align: "end",
            avatar: { alt: "You", size: "sm" },
            header: "You · 10:25",
            variant: "default",
            footer: [
              "Delivered · Read",
              Button({ variant: "ghost", size: "sm" }, "Copy"),
            ],
          },
          "Yes, I just pushed the changes. Try again.",
        ),
      ),
    },
    {
      title: "Header metadata",
      code: `Message({
  align: "end",
  avatar: { alt: "You", size: "sm" },
  header: "You · 01/01/2026 10:25 · edited Today 01:22",
}, "Yes, I just pushed the changes.")`,
      element: Message(
        {
          align: "end",
          avatar: { alt: "You", size: "sm" },
          header: "You · 01/01/2026 10:25 · edited Today 01:22",
        },
        "Yes, I just pushed the changes.",
      ),
    },
  ],
  options: [
    {
      name: "align",
      type: '"start" | "end"',
      default: '"start"',
      description: "Side of the conversation.",
    },
    {
      name: "avatar",
      type: "AvatarProps | Child",
      description: "Avatar data or a custom node shown beside the message.",
    },
    {
      name: "header",
      type: "Child",
      description: "Name, timestamp, edited info, or any header content.",
    },
    {
      name: "variant",
      type: "BubbleVariant",
      default: '"default"',
      description: "Visual variant of the message bubble.",
    },
    {
      name: "reactions",
      type: "Child | Child[]",
      description: "Reaction chips anchored to the bubble.",
    },
    {
      name: "footer",
      type: "Child | Child[]",
      description: "Delivery status, actions, or any footer content.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Message content rendered inside the bubble.",
    },
    {
      name: "MessageGroup",
      type: "wrapper",
      description: "Stacks consecutive messages.",
    },
  ],
};
