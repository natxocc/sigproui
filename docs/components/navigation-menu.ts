import type { ComponentPage } from "../page.ts";
import { menuItemFields } from "./menu.ts";

export const navigationMenuPage: ComponentPage = {
  id: "navigation-menu",
  title: "NavigationMenu",
  description: "Horizontal navigation with links and submenus.",
  demos: [
    {
      id: "submenu",
      label: "With submenu",
      code: `// import { NavigationMenu, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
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
      code: `// import { NavigationMenu } from "sigproui";

return NavigationMenu({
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
        "One entry per top-level link or dropdown menu.", of: [
          { name: "label", type: "string", description: "Entry title." },
          { name: "href", type: "string", description: "Link target; omit for a plain button entry." },
          { name: "active", type: "boolean", description: "Marks the current section." },
          { name: "items", type: 'MenuEntry[]', description: 'Optional dropdown submenu; the string "-" inserts a separator.', of: menuItemFields() },
        ] },
  ],
  events: [
    { name: "items[].items[].onSelect", type: "() => void", description: "Per-item handler for dropdown entries." },
  ],
};
