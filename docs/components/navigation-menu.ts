import type { ComponentPage } from "../page.ts";

export const navigationMenuPage: ComponentPage = {
  id: "navigation-menu",
  title: "NavigationMenu",
  description: "Horizontal navigation with links and submenus.",
  demos: [
    {
      id: "submenu",
      label: "With submenu",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
return NavigationMenu({
  items: [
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
  ],
});`,
    },
    {
      id: "links",
      label: "Links only",
      code: `return NavigationMenu({
  items: [
    { label: "Home", href: "#", active: true },
    { label: "Components", href: "#button" },
    { label: "Playground", href: "#button" },
  ],
});`,
    },
  ],
  props: [
    { name: "items", type: "NavigationItem[]", description:
        'Links ({ label, href?, active? }) or dropdown menus ({ label, items }) with "-" as a separator.' },
  ],
  events: [
    { name: "items[].items[].onSelect", type: "() => void", description: "Per-item handler for dropdown entries." },
  ],
};
