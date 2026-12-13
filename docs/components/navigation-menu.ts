import { NavigationMenu, toast } from "../../src/index.ts";
import type { NavigationItem } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const items: NavigationItem[] = [
  { label: "Home", href: "#", active: true },
  { label: "Documentation", href: "#command" },
  {
    label: "Products",
    items: [
      { label: "Components", onSelect: () => toast("Components") },
      { label: "Templates", onSelect: () => toast("Templates") },
      "-",
      { label: "Pricing", onSelect: () => toast("Pricing") },
    ],
  },
  { label: "Blog", href: "#toast" },
];

export const navigationMenuPage: ComponentPage = {
  id: "navigation-menu",
  title: "NavigationMenu",
  description: "Horizontal navigation with links and submenus.",
  examples: [
    {
      title: "With submenu",
      code: `NavigationMenu({
  items: [
    { label: "Home", href: "#", active: true },
    { label: "Documentation", href: "#command" },
    { label: "Products", items: [
      { label: "Components", onSelect: open },
      { label: "Templates", onSelect: open },
    ]},
  ],
})`,
      element: NavigationMenu({ items }),
    },
  ],
  options: [
    {
      name: "items",
      type: "NavigationItem[]",
      description:
        'Links (href, active) or dropdown menus (items) with "-" as a separator.',
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
