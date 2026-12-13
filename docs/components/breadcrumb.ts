import { Breadcrumb } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { label: "Home", href: "#" },
  { label: "Components", href: "#" },
  { label: "Breadcrumb" },
];

export const breadcrumbPage: ComponentPage = {
  id: "breadcrumb",
  title: "Breadcrumb",
  description: "Hierarchical navigation path.",
  examples: [
    {
      title: "Path with links",
      code: `Breadcrumb({
  items: [
    { label: "Home", href: "/" },
    { label: "Components", href: "/components" },
    { label: "Breadcrumb" },
  ],
})`,
      element: Breadcrumb({ items }),
    },
    {
      title: "Custom separator",
      code: `Breadcrumb({ items, separator: "›" })`,
      element: Breadcrumb({ items, separator: "›" }),
    },
  ],
  options: [
    {
      name: "items",
      type: "BreadcrumbItem[]",
      description: "Label and href (the last one is marked as the current page).",
    },
    {
      name: "separator",
      type: "Child",
      default: "chevron",
      description: "Separator between items.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
