import type { TypingDemo } from "./live-playground.ts";

/**
 * Home-page live builds. Each non-final chunk ends with a `preview` epilogue
 * that mounts everything typed so far, so the preview grows while the final
 * snippet stays idiomatic.
 */

const dashboard: TypingDemo = {
  id: "dashboard",
  label: "Dashboard",
  chunks: [
    {
      code: `// import { h, signal } from "@natxocc/sigpro";
// import { exposeTags } from "@natxocc/sigpro/tags"; // call exposeTags() once
// import "sigproui/theme.css"; // + components.css / layout.css
// import { Sidebar, Nav, Button, Card, Tabs, Table, Tag,
//          AvatarGroup, Avatar, Input, Switch, Toaster, toast } from "sigproui";

// Layout shell
const collapsed = signal(true);

const shell = (children) =>
  Sidebar(
    {
      class: "w-full",
      header: "Acme",
      items: [
        { label: "Overview", icon: "🏠", active: true },
        { label: "Projects", icon: "📁" },
        { label: "Team", icon: "👥" },
        { label: "Settings", icon: "⚙️" },
      ],
      collapsed,
      onCollapsedChange: (value) => collapsed(value),
      footer: Button({ variant: "ghost", size: "sm" }, "Log out"),
    },
    div({ class: "flex flex-col gap-3" }, children),
  );

`,
      preview: "return shell([]);",
    },
    {
      code: `// Top bar
const bar = () =>
  Nav({
    sticky: false,
    start: span({ class: "font-bold" }, "Overview"),
    end: Button({
      size: "sm",
      onclick: () => toast({ title: "Changes saved", variant: "success" }),
    }, "Save"),
  });

`,
      preview: "return shell([bar()]);",
    },
    {
      code: `// Metrics
const stats = () =>
  div({
    class: "grid gap-3",
    style: "grid-template-columns:repeat(auto-fit,minmax(5.5rem,1fr));",
  }, [
    Card({ title: "Revenue" },
      h("strong", { style: "font-size:1.4rem;" }, "$48k")),
    Card({ title: "Users" },
      h("strong", { style: "font-size:1.4rem;" }, "2,410")),
    Card({ title: "Churn" },
      h("strong", { style: "font-size:1.4rem;" }, "1.2%")),
  ]);

`,
      preview: "return shell([bar(), stats()]);",
    },
    {
      code: `// Projects & team tabs
const active = signal("projects");
const projects = [
  { name: "Website", status: "Active" },
  { name: "Mobile app", status: "Review" },
  { name: "API v2", status: "Active" },
];

const tabs = () =>
  Tabs({
    value: active,
    onValueChange: active,
    items: [
      {
        value: "projects",
        label: "Projects",
        content: Table({
          columns: [
            { key: "name", header: "Project" },
            {
              key: "status",
              header: "Status",
              cell: (row) =>
                Tag(
                  { variant: row.status === "Active" ? "success" : "warning" },
                  row.status,
                ),
            },
          ],
          rows: projects,
        }),
      },
      {
        value: "team",
        label: "Team",
        content: div({ class: "flex items-center gap-3" }, [
          AvatarGroup(
            { "aria-label": "Team" },
            Avatar({ alt: "Ada Lovelace" }),
            Avatar({ alt: "Alan Turing" }),
            Avatar({ alt: "Grace Hopper" }),
          ),
          Tag({ variant: "info" }, "8 members"),
        ]),
      },
    ],
  });

`,
      preview: "return shell([bar(), stats(), tabs()]);",
    },
    {
      code: `// New project form
const form = () =>
  div({ class: "flex flex-wrap items-center gap-3" }, [
    div({ class: "flex-1 min-w-40" }, [
      Input({ size: "sm", placeholder: "New project…" }),
    ]),
    label({ class: "flex items-center gap-2" }, [
      Switch({ checked: true }),
      span("Notifications"),
    ]),
  ]);

`,
      preview: "return shell([bar(), stats(), tabs(), form()]);",
    },
    {
      code: `return shell([bar(), stats(), tabs(), form()]);
`,
      pause: 0,
    },
  ],
};

const chat: TypingDemo = {
  id: "chat",
  label: "Chat",
  chunks: [
    {
      code: `// import { signal } from "@natxocc/sigpro";
// import { exposeTags } from "@natxocc/sigpro/tags"; // call exposeTags() once
// import "sigproui/theme.css"; // + components.css / layout.css
// import { Card, Message, Input, Button } from "sigproui";

// Team chat
const thread = signal([
  {
    align: "start",
    avatar: { alt: "Ada Lovelace", size: "sm" },
    header: "Ada",
    time: "10:24",
    variant: "secondary",
    content: "The new dashboard is live. Want to see it?",
  },
  {
    align: "end",
    avatar: { alt: "You", size: "sm" },
    header: "You",
    time: "10:25",
    status: "read",
    content: "Already typing in it 😄",
  },
]);

const messages = () => Message({ items: thread });

`,
      preview: 'return Card({ title: "Team chat" }, messages());',
    },
    {
      code: `// Composer
const draft = signal("");

const send = () => {
  if (!draft().trim()) return;
  thread([
    ...thread(),
    {
      align: "end",
      header: "You",
      time: "now",
      status: "sent",
      content: draft(),
    },
  ]);
  draft("");
};

const composer = () =>
  div({ class: "flex items-center gap-2" }, [
    Input({
      size: "sm",
      placeholder: "Write a message…",
      value: draft,
      oninput: (e) => draft(e.target.value),
    }),
    Button({ size: "sm", onclick: send }, "Send"),
  ]);

`,
      preview: `return Card({ title: "Team chat" },
  div({ class: "flex flex-col gap-3" }, [messages(), composer()]));`,
    },
    {
      code: `return Card({ title: "Team chat" },
  div({ class: "flex flex-col gap-3" }, [
    div({ style: "height:18rem; overflow:auto;" }, messages()),
    composer(),
  ]),
);
`,
      pause: 0,
    },
  ],
};

const analytics: TypingDemo = {
  id: "analytics",
  label: "Analytics",
  chunks: [
    {
      code: `// import { h, signal } from "@natxocc/sigpro";
// import { exposeTags } from "@natxocc/sigpro/tags"; // call exposeTags() once
// import "sigproui/theme.css"; // + components.css / layout.css
// import { Nav, Select, Card, Chart, Progress } from "sigproui";

// Analytics
const range = signal("7");

const data = Array.from({ length: 30 }, (_, i) => ({
  day: "D" + (i + 1),
  visits: 320 + ((i * 53) % 260),
}));

const rows = () => data.slice(-Number(range()));

const bar = () =>
  Nav({
    sticky: false,
    start: span({ class: "font-bold" }, "Analytics"),
    end: Select({
      size: "sm",
      items: [
        { value: "7", label: "7 days" },
        { value: "30", label: "30 days" },
      ],
      value: range,
      onValueChange: (value) => range(value),
    }),
  });

`,
      preview: `return div({ class: "flex flex-col gap-3 w-full" }, [bar()]);`,
    },
    {
      code: `// Visits chart
const visits = () =>
  Card({ title: "Visits" },
    Chart({
      type: "area",
      data: rows,
      x: "day",
      y: [{ key: "visits", label: "Visits", color: "#3b82f6" }],
      smooth: true,
      zoom: true,
      height: 200,
      "aria-label": "Visits per day",
    }),
  );

`,
      preview: `return div({ class: "flex flex-col gap-3 w-full" }, [bar(), visits()]);`,
    },
    {
      code: `// Summary
const summary = () =>
  div({
    class: "grid gap-3",
    style: "grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));",
  }, [
    Card({ title: "Conversion" },
      div({ class: "flex flex-col gap-2" }, [
        Progress({ value: 64 }),
        span({ class: "demo-state" }, "64% of signups"),
      ]),
    ),
    Card({ title: "Response" },
      h("strong", { style: "font-size:1.4rem;" }, "120 ms"),
    ),
  ]);

`,
      preview: `return div({ class: "flex flex-col gap-3 w-full" }, [bar(), visits(), summary()]);`,
    },
    {
      code: `return div({ class: "flex flex-col gap-3 w-full" }, [bar(), visits(), summary()]);
`,
      pause: 0,
    },
  ],
};

export const typingDemos: TypingDemo[] = [dashboard, chat, analytics];
