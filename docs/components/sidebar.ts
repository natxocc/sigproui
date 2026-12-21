import type { ComponentPage } from "../page.ts";

export const sidebarPage: ComponentPage = {
  id: "sidebar",
  title: "Sidebar",
  description: "Layout with collapsible sidebar and main content.",
  demos: [
    {
      id: "basic",
      label: "Sidebar navigation",
      code: `return Sidebar(
  {
    header: "Acme",
    items: [
      { label: "Home", icon: "🏠", active: true },
      { label: "Projects", icon: "📁" },
      { label: "Team", icon: "👥" },
      { label: "Settings", icon: "⚙️" },
    ],
    footer: Button({ variant: "ghost", size: "sm" }, "Log out"),
  },
  div([
    h("h3", { class: "mb-2" }, "Main content"),
    p({ style: "margin:0; color:var(--muted-foreground)" }, "Collapse the bar with ☰; labels are hidden and only the icon remains."),
  ]),
);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `const collapsed = signal(false);

return div({ class: "flex flex-col gap-2" }, [
  Sidebar(
    {
      header: "Acme",
      items: [
        { label: "Home", icon: "🏠", active: true },
        { label: "Projects", icon: "📁" },
        { label: "Team", icon: "👥" },
        { label: "Settings", icon: "⚙️" },
      ],
      collapsed,
      onCollapsedChange: (v) => collapsed(v),
      footer: Button({ variant: "ghost", size: "sm" }, "Log out"),
    },
    p("Main content…"),
  ),
  p({ class: "demo-desc" }, () => "collapsed = " + collapsed()),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Main content rendered next to the sidebar (<main>); passed positionally after the props object.",
  },
  props: [
    { name: "header", type: "Child", description: "Brand or top title." },
    { name: "items", type: "SidebarItem[]", description: "One entry per link.", of: [
        { name: "label", type: "Child", description: "Link text." },
        { name: "href", type: "string", description: "Link target; omit for a plain button entry." },
        { name: "icon", type: "Child", description: "Leading icon content." },
        { name: "active", type: "boolean", description: "Marks the current section." },
      ] },
    { name: "footer", type: "Child | Child[]", description: "Actions at the foot of the sidebar." },
    { name: "collapsed", type: "boolean | (() => boolean)", description: "Controlled collapsed state (reactive getter or value)." },
  ],
  events: [
    { name: "onCollapsedChange", type: "(collapsed: boolean) => void", description: "Called when the sidebar collapses or expands." },
  ],
};
