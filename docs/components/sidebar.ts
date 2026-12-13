import { h } from "sigpro";
import { Button, Sidebar } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { label: "Home", icon: "🏠", active: true },
  { label: "Projects", icon: "📁" },
  { label: "Team", icon: "👥" },
  { label: "Settings", icon: "⚙️" },
];

export const sidebarPage: ComponentPage = {
  id: "sidebar",
  title: "Sidebar",
  description: "Layout with collapsible sidebar and main content.",
  examples: [
    {
      title: "Sidebar navigation",
      code: `Sidebar({
  header: "Acme",
  items: [
    { label: "Home", icon: "🏠", active: true },
    { label: "Projects", icon: "📁" },
    { label: "Team", icon: "👥" },
    { label: "Settings", icon: "⚙️" },
  ],
  footer: Button({ variant: "ghost", size: "sm" }, "Log out"),
  children: p("Main content…"),
})`,
      element: Sidebar({
        header: "Acme",
        items,
        footer: Button({ variant: "ghost", size: "sm" }, "Log out"),
        children: [
          h("h3", { class: "mb-2" }, "Main content"),
          p(
            { class: "m-0", style: "color:var(--muted-foreground)" },
            "Collapse the bar with ☰; labels are hidden and only the icon remains.",
          ),
        ],
      }),
    },
  ],
  options: [
    {
      name: "header",
      type: "Child",
      description: "Brand or top title.",
    },
    {
      name: "items",
      type: "SidebarItem[]",
      description: "Links with label, icon, and reactive active.",
    },
    {
      name: "footer",
      type: "Child | Child[]",
      description: "Actions at the foot of the sidebar.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Main content.",
    },
  ],
};
