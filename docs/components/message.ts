import {
  Avatar,
  Bubble,
  BubbleContent,
  Button,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

export const messagePage: ComponentPage = {
  id: "message",
  title: "Message",
  description:
    "Mensajes con avatar, nombre, estado y acciones. MessageGroup los apila y Bubble es la superficie visible.",
  examples: [
    {
      title: "Conversación",
      code: `MessageGroup({},
  Message({ align: "start" },
    MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "Rocío · 10:24"),
      Bubble({ variant: "secondary" }, BubbleContent({}, "¿Has revisado el registro?")),
    ),
  ),

  Message({ align: "end" },
    MessageAvatar({}, Avatar({ alt: "Tú", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "Tú · 10:25"),
      Bubble({ variant: "default" }, BubbleContent({}, "Sí, acabo de subir los cambios.")),
      MessageFooter({}, "Entregado · Leído",
        Button({ variant: "ghost", size: "sm" }, "Copiar")),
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
            Bubble(
              { variant: "secondary" },
              BubbleContent({}, "¿Has revisado el registro? Ayer falló el deploy."),
            ),
          ),
        ),
        Message(
          { align: "end" },
          MessageAvatar({}, Avatar({ alt: "Tú", size: "sm" })),
          MessageContent(
            {},
            MessageHeader({}, "Tú · 10:25"),
            Bubble(
              { variant: "default" },
              BubbleContent({}, "Sí, acabo de subir los cambios. Prueba otra vez."),
            ),
            MessageFooter(
              {},
              "Entregado · Leído",
              Button({ variant: "ghost", size: "sm" }, "Copiar"),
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
      description: "Lado de la conversación (también acepta role).",
    },
    {
      name: "MessageAvatar / MessageContent",
      type: "slots",
      description: "Avatar y cuerpo del mensaje.",
    },
    {
      name: "MessageHeader / MessageFooter",
      type: "slots",
      description: "Metadatos arriba (nombre, hora) y acciones abajo.",
    },
    {
      name: "MessageGroup",
      type: "wrapper",
      description: "Apila mensajes consecutivos.",
    },
  ],
};
