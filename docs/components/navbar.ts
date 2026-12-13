import { signal } from "sigpro";
import { Button, NavBar } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const page = signal("home");

const items = [
  {
    label: "Home",
    active: () => page() === "home",
    onClick: () => page("home"),
  },
  {
    label: "Components",
    active: () => page() === "components",
    onClick: () => page("components"),
  },
  {
    label: "Documentation",
    active: () => page() === "documentation",
    onClick: () => page("documentation"),
  },
  {
    label: "Pricing",
    active: () => page() === "pricing",
    onClick: () => page("pricing"),
  },
];

export const navbarPage: ComponentPage = {
  id: "navbar",
  title: "NavBar",
  description:
    "Top bar with brand, links, and actions. On mobile, links collapse into a dropdown menu.",
  examples: [
    {
      title: "Reactive navigation",
      code: `const page = signal("home");

NavBar({
  brand: "sigproui",
  items: [
    { label: "Home", active: () => page() === "home",
      onClick: () => page("home") },
    { label: "Components", active: () => page() === "components",
      onClick: () => page("components") },
  ],
  actions: [
    Button({ variant: "ghost", size: "sm" }, "Sign in"),
    Button({ size: "sm" }, "Get started"),
  ],
})`,
      element: [
        NavBar({
          brand: "sigproui",
          items,
          actions: [
            Button({ variant: "ghost", size: "sm" }, "Sign in"),
            Button({ size: "sm" }, "Get started"),
          ],
        }),
        p({ class: "demo-state" }, () => `page = ${page()}`),
      ],
    },
  ],
  options: [
    {
      name: "brand",
      type: "Child",
      description: "Brand or logo on the left.",
    },
    {
      name: "items",
      type: "NavBarItem[]",
      description: "Links with label, reactive active, and onClick.",
    },
    {
      name: "actions",
      type: "Child | Child[]",
      description: "Actions on the right (buttons, avatar…).",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
