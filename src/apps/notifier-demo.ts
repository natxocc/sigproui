import type {
  NotifierActionOutcome,
  NotifierNoticeInput,
  NotifierSource,
  NotifierSourceEvent,
} from "./notifier-model.ts";

export interface NotifierDemoSource extends NotifierSource {
  /** Simulate a new event from this app. */
  push(notice: NotifierNoticeInput): void;
  /** Simulate the app resolving or removing a notice. */
  retract(ref: { id?: string; groupKey?: string }): void;
}

export interface NotifierDemo {
  sources: NotifierDemoSource[];
  chat: NotifierDemoSource;
  mail: NotifierDemoSource;
  chatwoot: NotifierDemoSource;
}

interface DemoSourceConfig {
  id: string;
  name: string;
  icon: string;
  color: string;
  initial: NotifierNoticeInput[];
  execute?: (
    notice: Parameters<NonNullable<NotifierSource["execute"]>>[0],
    action: Parameters<NonNullable<NotifierSource["execute"]>>[1],
  ) => NotifierActionOutcome | void;
}

function demoSource(config: DemoSourceConfig): NotifierDemoSource {
  const notices = new Map<string, NotifierNoticeInput>();
  for (const notice of config.initial) notices.set(notice.id, notice);
  const listeners = new Set<(event: NotifierSourceEvent) => void>();

  return {
    id: config.id,
    name: config.name,
    icon: config.icon,
    color: config.color,
    list: () => [...notices.values()],
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    ...(config.execute ? { execute: config.execute } : {}),
    push: (notice) => {
      notices.set(notice.id, notice);
      for (const listener of [...listeners]) listener({ type: "upsert", notice });
    },
    retract: (ref) => {
      if (ref.id) notices.delete(ref.id);
      if (ref.groupKey) {
        for (const [id, notice] of notices) {
          if ((notice.groupKey ?? notice.id) === ref.groupKey) notices.delete(id);
        }
      }
      for (const listener of [...listeners]) listener({ type: "retract", ...ref });
    },
  };
}

/**
 * Ready-to-render fixture: simulated Chat, Mail and Chatwoot sources with
 * notices, suggestions, deep-link targets and quick actions. No backend.
 */
export function createNotifierDemo(options: { now?: Date | number } = {}): NotifierDemo {
  const now =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === "number"
        ? options.now
        : Date.now();
  const MIN = 60_000;
  const at = (minutesAgo: number): number => now - minutesAgo * MIN;

  const chat = demoSource({
    id: "chat",
    name: "Chat",
    icon: "at-sign",
    color: "var(--success)",
    initial: [
      {
        id: "mention-1",
        groupKey: "launch",
        title: "@Mara te ha mencionado en #lanzamiento",
        body: "¿Puedes revisar la nota de prensa antes de publicar? Hay una cifra que no me cuadra.",
        kind: "mention",
        priority: "normal",
        createdAt: at(4),
        target: { path: "/chat/launch", label: "Chat" },
        actions: [{ id: "open-chat", label: "Open in Chat", kind: "open", primary: true }],
        suggestion: { actionId: "open-chat", reason: "Ana te mencionó hace 4 minutos." },
      },
      {
        id: "dm-1",
        groupKey: "delivery",
        title: "Nuevo mensaje de Leo Martín",
        body: "¿Confirmamos la entrega del viernes?",
        kind: "message",
        priority: "normal",
        createdAt: at(11),
        target: { path: "/chat/leo", label: "Chat" },
        actions: [{ id: "open-chat", label: "Open in Chat", kind: "open", primary: true }],
      },
    ],
  });

  const mail = demoSource({
    id: "mail",
    name: "Mail",
    icon: "mail",
    color: "var(--warning)",
    initial: [
      {
        id: "mail-307",
        groupKey: "thread-307",
        title: "Factura duplicada de marzo",
        body: "Pedro Gómez: «Me habéis cobrado dos veces la cuota de marzo. ¿Podéis revisarlo?»",
        kind: "urgent",
        priority: "high",
        createdAt: at(18),
        target: { path: "/mail/thread/307", label: "Mail" },
        actions: [
          { id: "open-mail", label: "Open in Mail", kind: "open", primary: true },
          { id: "mark-read", label: "Mark as read", kind: "quick" },
        ],
        suggestion: { actionId: "open-mail", reason: "Correo marcado como urgente y sin leer." },
      },
    ],
    execute: (_notice, action) => {
      if (action.id === "mark-read") {
        return { remove: true, read: true, message: "Marked as read in Mail." };
      }
      throw new Error("Mail does not support that action.");
    },
  });

  const chatwoot = demoSource({
    id: "chatwoot",
    name: "Chatwoot",
    icon: "inbox",
    color: "var(--info)",
    initial: [
      {
        id: "cw-42",
        groupKey: "conversation-42",
        title: "Conversación sin responder: Carlos Méndez",
        body: "«No puedo acceder a la factura de marzo. La página me da un error al iniciar sesión.»",
        kind: "sla",
        priority: "critical",
        createdAt: at(9),
        target: { path: "/chatwoot/conversations/42", label: "Chatwoot" },
        actions: [
          { id: "open-cw", label: "Open in Chatwoot", kind: "open", primary: true },
          { id: "claim-cw", label: "Claim conversation", kind: "quick" },
        ],
        suggestion: {
          actionId: "claim-cw",
          reason: "Lleva 12 minutos sin respuesta y nadie la ha reclamado.",
        },
      },
      {
        id: "cw-51",
        groupKey: "conversation-51",
        title: "Nueva conversación en Ventas",
        body: "Laura Pérez: «¿Tenéis plan para equipos de 20 personas?»",
        kind: "conversation",
        priority: "normal",
        createdAt: at(25),
        target: { path: "/chatwoot/conversations/51", label: "Chatwoot" },
        actions: [
          { id: "open-cw", label: "Open in Chatwoot", kind: "open", primary: true },
          { id: "claim-cw", label: "Claim conversation", kind: "quick" },
        ],
      },
    ],
    execute: (_notice, action) => {
      if (action.id === "claim-cw") {
        return { remove: true, read: true, message: "Conversation claimed in Chatwoot." };
      }
      throw new Error("Chatwoot does not support that action.");
    },
  });

  return { sources: [chat, mail, chatwoot], chat, mail, chatwoot };
}
