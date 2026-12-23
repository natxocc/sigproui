import type { ComponentPage } from "../page.ts";

export const sidebarPage: ComponentPage = {
  id: "sidebar",
  title: "Sidebar",
  description:
    "Layout with a collapsible sidebar, header/footer slots and navigation items. Items can be links (`href`) or buttons with `onSelect`, and support icons, active state, badges and disabled state.",
  demos: [
    {
      id: "basic",
      label: "Sidebar navigation",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Sidebar } from "sigproui";

return Sidebar(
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
      id: "actions",
      label: "Actions, badges & disabled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Sidebar } from "sigproui";

// Items work as buttons (onSelect) or links (href), with reactive active
// state, badges and disabled entries. Call event.preventDefault() in onSelect
// to handle SPA navigation yourself.
const current = signal("home");
const log = signal("Pick a section");

const go = (id, label) => () => {
  current(id);
  log(label + " selected");
};

return div({ class: "flex flex-col gap-2" }, [
  Sidebar(
    {
      header: "Acme",
      items: [
        { label: "Home", icon: "🏠", active: () => current() === "home", onSelect: go("home", "Home") },
        { label: "Projects", icon: "📁", badge: "3", active: () => current() === "projects", onSelect: go("projects", "Projects") },
        { label: "Team", icon: "👥", disabled: true },
        { label: "Docs", icon: "📄", href: "#/components/sidebar" },
      ],
      onSelect: (item, index) => console.log("selected", index, item.label),
    },
    p(() => log()),
  ),
  p({ class: "demo-desc" }, () => "current = " + current()),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Sidebar } from "sigproui";

const collapsed = signal(false);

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
    {
      name: "items",
      type: "SidebarItem[] | (() => SidebarItem[])",
      description: "One entry per navigation item (static array or reactive getter).",
      of: [
        { name: "label", type: "Child", description: "Item text." },
        { name: "href", type: "string", description: "Link target; omit to render a button." },
        { name: "icon", type: "Child", description: "Leading icon content." },
        { name: "active", type: "boolean | (() => boolean)", description: "Marks the current section (also sets aria-current=\"page\")." },
        { name: "disabled", type: "boolean | (() => boolean)", description: "Disables the item and blocks activation." },
        { name: "badge", type: "Child", description: "Trailing badge (counts, status…) hidden when collapsed." },
        { name: "onSelect", type: "(event: MouseEvent) => void", description: "Called when the item is activated; call event.preventDefault() to cancel link navigation." },
      ],
    },
    { name: "footer", type: "Child | Child[]", description: "Actions at the foot of the sidebar." },
    { name: "collapsed", type: "boolean | (() => boolean)", description: "Controlled collapsed state (reactive getter or value)." },
  ],
  events: [
    { name: "onCollapsedChange", type: "(collapsed: boolean) => void", description: "Called when the sidebar collapses or expands." },
    { name: "onSelect", type: "(item: SidebarItem, index: number, event: MouseEvent) => void", description: "Called when any enabled item is activated, after its own onSelect." },
  ],
};
