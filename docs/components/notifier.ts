import type { ComponentPage } from "../page.ts";

const demoCode = `// import { signal } from "sigpro";
// import { Notifier, createNotifierDemo } from "sigproui/apps";
// import "sigproui/apps.css";

const demo = createNotifierDemo();
const lastOpened = signal("—");

const open = (target) => {
  lastOpened((target.label || target.source || "App") + " · " + (target.path || ""));
};

return div(
  {
    style:
      "min-height:300px;padding:1.25rem;border:1px dashed var(--border);border-radius:var(--radius);display:flex;flex-direction:column;gap:.5rem;",
  },
  [
    strong({}, "Simulated SigProCloud apps"),
    span({ style: "color:var(--muted-foreground);font-size:.85rem;" }, () => "Opened: " + lastOpened()),
    div({ style: "display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;" }, [
      Button(
        {
          variant: "outline",
          size: "sm",
          onclick: () =>
            demo.chat.push({
              id: "live-" + Date.now(),
              groupKey: "launch",
              title: "Nueva mención en #lanzamiento",
              body: "¿Puedes revisar la cifra antes de publicar?",
              priority: "high",
              createdAt: Date.now(),
              target: { path: "/chat/launch", label: "Chat" },
              actions: [{ id: "open-chat", label: "Open in Chat", kind: "open", primary: true }],
            }),
        },
        "Simulate a live Chat mention",
      ),
      span({ style: "color:var(--muted-foreground);font-size:.8rem;" }, "Then use the bubble in the bottom-right corner (or switch it to Focus first)."),
    ]),
    Notifier({
      sources: demo.sources,
      onOpen: open,
      shortcuts: [
        { id: "chat", label: "Chat", icon: "at-sign", color: "var(--success)", onSelect: () => open({ source: "chat", path: "/chat", label: "Chat" }) },
        { id: "mail", label: "Mail", icon: "mail", color: "var(--warning)", onSelect: () => open({ source: "mail", path: "/mail", label: "Mail" }) },
        { id: "chatwoot", label: "Chatwoot", icon: "inbox", color: "var(--info)", onSelect: () => open({ source: "chatwoot", path: "/chatwoot", label: "Chatwoot" }) },
      ],
    }),
  ],
);`;

export const notifierPage: ComponentPage = {
  id: "notifier",
  title: "Notifier",
  kind: "app",
  description:
    "One cross-app notification and action center. Closed it is a floating bubble with the pending count; compact it shows a recommendation and urgent notices; full it becomes the notification center with history, filters, sources and search. Apps emit a short summary, a deep-link target and the actions they allow: Notifier groups updates, tracks read/snooze/done, applies an Available/Focus/Paused interruption policy and delegates every action back to the source adapter. It never renders an email or a chat conversation. `createNotifierDemo()` provides simulated Chat, Mail and Chatwoot sources with no backend.",
  demos: [{ id: "ecosystem", label: "Ecosystem bubble + center", code: demoCode }],
  usage: `Notifier({
  sources,          // apps that emit notices and execute quick actions
  onOpen,           // host-owned deep-link navigation
  shortcuts?,       // quick-access buttons
  position?,        // "bottom-right" | "bottom-left"
  defaultMode?,     // "available" | "focus" | "paused"
})`,
  props: [
    {
      name: "sources",
      type: "NotifierSource[]",
      description:
        "Apps connected to the center. Each source exposes id, name, icon, color, initial list(), subscribe() for live events and optional execute() for its quick actions.",
    },
    {
      name: "onOpen",
      type: "(target: NotifierTarget, notice: NotifierNotice) => void",
      description:
        "Called when the user opens a notice or an open action. The host routes to the exact place in Chat, Mail, Chatwoot or any other app.",
    },
    {
      name: "shortcuts",
      type: "NotifierShortcut[]",
      description: "Quick-access buttons or links shown in the compact panel (apps, pinned destinations…).",
    },
    {
      name: "position",
      type: "\"bottom-right\" | \"bottom-left\"",
      default: "\"bottom-right\"",
      description: "Corner for the bubble, compact panel and peek cards. Use bottom-left when another widget owns the right corner.",
    },
    {
      name: "defaultMode",
      type: "\"available\" | \"focus\" | \"paused\"",
      default: "\"available\"",
      description:
        "Initial interruption policy. Available lets normal/high/critical notices peek; Focus only lets critical ones through; Paused mutes all peeks while still collecting notices.",
    },
    {
      name: "title",
      type: "string",
      default: "\"Notifications\"",
      description: "Label used for the compact panel and bubble.",
    },
  ],
  events: [
    {
      name: "source.subscribe(listener)",
      type: "(event: NotifierSourceEvent) => void",
      description:
        "Source reports `{ type: \"upsert\", notice }` or `{ type: \"retract\", id? | groupKey? }`. Upserts sharing a groupKey update one notice and revive done/snoozed ones. Retracting removes stale notices when the app resolves them elsewhere.",
    },
    {
      name: "source.execute(notice, action)",
      type: "(notice, action) => NotifierActionOutcome | void | Promise<…>",
      description:
        "Runs a `quick` action inside the source app. Return `{ remove: true, message? }` to mark the notice done, or throw to show an error. `open` actions go through `onOpen` instead.",
    },
  ],
  content: {
    type: "—",
    description:
      "Notifier renders its own bubble, compact panel, peek cards and full center. Mount it once in the application shell.",
  },
};
