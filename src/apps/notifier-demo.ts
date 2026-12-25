import type {
  NotifierNoticeInput,
  NotifierSource,
} from "./notifier-model.ts";

export interface NotifierDemoSource extends NotifierSource {
  /** Simulate a new event from this app. */
  push(notice: NotifierNoticeInput): void;
  /** Simulate the app resolving or removing a notice. */
  retract(id: string): void;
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
}

function demoSource(config: DemoSourceConfig): NotifierDemoSource {
  const notices = new Map<string, NotifierNoticeInput>();
  for (const notice of config.initial) notices.set(notice.id, notice);
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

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
    execute: (_notice, action) => {
      if (action.id === "mark-read" || action.id === "claim-cw") {
        notices.delete(_notice.id);
        emit();
      }
    },
    push: (notice) => {
      notices.set(notice.id, notice);
      emit();
    },
    retract: (id) => {
      notices.delete(id);
      emit();
    },
  };
}

/**
 * Ready-to-render fixture: simulated Chat, Mail and Chatwoot sources.
 * No backend; sources own their lists and update subscribers.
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
        title: "@Mara te ha mencionado en #lanzamiento",
        body: "Tienes una mención pendiente en Chat.",
        kind: "mention",
        priority: "normal",
        createdAt: at(4),
        target: { path: "/chat/launch", label: "Chat" },
      },
      {
        id: "dm-1",
        title: "Nuevo mensaje de Leo Martín",
        body: "Tienes un mensaje pendiente en Chat.",
        kind: "message",
        priority: "normal",
        createdAt: at(11),
        target: { path: "/chat/leo", label: "Chat" },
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
        title: "Factura duplicada de marzo",
        body: "Pedro Gómez ha respondido a tu hilo.",
        kind: "urgent",
        priority: "high",
        createdAt: at(18),
        target: { path: "/mail/thread/307", label: "Mail" },
        actions: [{ id: "mark-read", label: "Mark as read", icon: "check" }],
      },
    ],
  });

  const chatwoot = demoSource({
    id: "chatwoot",
    name: "Chatwoot",
    icon: "inbox",
    color: "var(--info)",
    initial: [
      {
        id: "cw-42",
        title: "Conversación sin responder: Carlos Méndez",
        body: "Lleva 12 minutos sin respuesta y nadie la ha reclamado.",
        kind: "sla",
        priority: "critical",
        createdAt: at(9),
        target: { path: "/chatwoot/conversations/42", label: "Chatwoot" },
        actions: [{ id: "claim-cw", label: "Claim conversation", primary: true }],
      },
      {
        id: "cw-51",
        title: "Nueva conversación en Ventas",
        body: "Laura Pérez pregunta por el plan de equipos.",
        kind: "conversation",
        priority: "normal",
        createdAt: at(25),
        target: { path: "/chatwoot/conversations/51", label: "Chatwoot" },
        actions: [{ id: "claim-cw", label: "Claim conversation", primary: true }],
      },
    ],
  });

  return { sources: [chat, mail, chatwoot], chat, mail, chatwoot };
}
