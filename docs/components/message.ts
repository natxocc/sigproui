import {
  Avatar,
  Bubble,
  BubbleContent,
  BubbleReactions,
  Button,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "../../src/index.ts";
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
      code: `MessageGroup({},
  Message({ align: "start" },
    MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "Rocío · 10:24"),
      Bubble({ variant: "secondary" },
        BubbleContent({}, "Have you checked the log?"),
        BubbleReactions({}, span({}, "👍 2")),
      ),
    ),
  ),

  Message({ align: "end" },
    MessageAvatar({}, Avatar({ alt: "You", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "You · 10:25"),
      Bubble({ variant: "default" }, BubbleContent({}, "Yes, I just pushed the changes.")),
      MessageFooter({}, "Delivered · Read",
        Button({ variant: "ghost", size: "sm" }, "Copy")),
    ),
  ),
)`,
      element: MessageGroup(
        {},
        Message(
          { align: "start" },
          MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
          MessageContent(
            {},
            MessageHeader({}, "Rocío · 10:24"),
            Bubble({ variant: "secondary" },
              BubbleContent({}, "Have you checked the log? Yesterday the deploy failed."),
              BubbleReactions({ "aria-label": "Reactions" }, span({}, "👍 2")),
            ),
          ),
        ),
        Message(
          { align: "end" },
          MessageAvatar({}, Avatar({ alt: "You", size: "sm" })),
          MessageContent(
            {},
            MessageHeader({}, "You · 10:25"),
            Bubble(
              { variant: "default" },
              BubbleContent({}, "Yes, I just pushed the changes. Try again."),
            ),
            MessageFooter(
              {},
              "Delivered · Read",
              Button({ variant: "ghost", size: "sm" }, "Copy"),
            ),
          ),
        ),
      ),
    },
  ],
  options: [
    {
      name: "Message align",
      type: '"start" | "end"',
      default: '"start"',
      description: "Side of the conversation (also accepts role).",
    },
    {
      name: "MessageAvatar / MessageContent",
      type: "slots",
      description: "Avatar and message body.",
    },
    {
      name: "MessageHeader / MessageFooter",
      type: "slots",
      description: "Metadata at the top (name, time) and actions at the bottom.",
    },
    {
      name: "MessageGroup",
      type: "wrapper",
      description: "Stacks consecutive messages.",
    },
  ],
};
