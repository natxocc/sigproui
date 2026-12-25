import type { ComponentPage } from "../page.ts";

const demoCode = `// import { signal } from "ignajs";
// import { Notifier, createNotifierDemo } from "ignaui/apps";
// import "ignaui/apps.css";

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
    strong({}, "Simulated ignaCloud apps"),
    span({ style: "color:var(--muted-foreground);font-size:.85rem;" }, () => "Opened: " + lastOpened()),
    div({ style: "display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;" }, [
      Button(
        {
          variant: "outline",
          size: "sm",
          onclick: () =>
            demo.chat.push({
              id: "live-" + Date.now(),
              title: "Nueva mención en #lanzamiento",
              body: "Tienes una mención pendiente en Chat.",
              priority: "high",
              createdAt: Date.now(),
              target: { path: "/chat/launch", label: "Chat" },
            }),
        },
        "Simulate a live Chat mention",
      ),
      span({ style: "color:var(--muted-foreground);font-size:.8rem;" }, "Then open the bell in the top bar."),
    ]),
    Notifier({
      sources: demo.sources,
      onOpen: open,
    }),
  ],
);`;

export const notifierPage: ComponentPage = {
  id: "notifier",
  title: "Notifier",
  kind: "app",
  description:
    "A notification bell with a dropdown panel. Each source owns its notices and read state: it returns the current summaries from list(), calls subscribers when they change and handles quick actions through execute(). Notifier only counts unread notices, displays them, links each one to its target and delegates actions. It never copies an email or a chat conversation and keeps no local timers or read state. `createNotifierDemo()` provides simulated Chat, Mail and Chatwoot sources with no backend.",
  demos: [{ id: "ecosystem", label: "Bell + sources", code: demoCode }],
  usage: `Notifier({
  sources,          // apps that own notices and execute quick actions
  onOpen,           // host-owned deep-link navigation
  title?,           // panel title, defaults to "Notifications"
})`,
  props: [
    {
      name: "sources",
      type: "NotifierSource[]",
      description:
        "Apps connected to the bell. Each source exposes id, name, icon, color, list() for its current notices, subscribe() for changes and optional execute() for quick actions.",
    },
    {
      name: "onOpen",
      type: "(target: NotifierTarget, notice: NotifierNotice) => void",
      description:
        "Called when the user opens a notice. The host routes to the exact place in Chat, Mail, Calendar or any other app and updates read state on the owning app.",
    },
    {
      name: "title",
      type: "string",
      default: "\"Notifications\"",
      description: "Label used for the panel header and trigger.",
    },
  ],
  events: [
    {
      name: "source.list()",
      type: "() => NotifierNoticeInput[]",
      description:
        "Returns the app's current notices. Each notice carries a short summary, optional target and the quick actions the app allows.",
    },
    {
      name: "source.subscribe(listener)",
      type: "(listener: () => void) => () => void",
      description:
        "Calls the listener whenever the source's notices or read state changed. Notifier re-reads all sources. No event shape is needed.",
    },
    {
      name: "source.execute(notice, action)",
      type: "(notice, action) => void | Promise<void>",
      description:
        "Runs a quick action inside the source app and updates its own list. Errors thrown here are shown in the panel.",
    },
  ],
  content: {
    type: "—",
    description:
      "Notifier renders the bell and its dropdown panel. Mount it once in the application top bar (for example in Nav.end).",
  },
};
