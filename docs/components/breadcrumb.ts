import type { ComponentPage } from "../page.ts";

export const breadcrumbPage: ComponentPage = {
  id: "breadcrumb",
  title: "Breadcrumb",
  description: "Hierarchical navigation path.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `return Breadcrumb({
  items: [
    { label: "Home", href: "#" },
    { label: "Components", href: "#" },
    { label: "Breadcrumb" },
  ],
});`,
    },
    {
      id: "separators",
      label: "Separators",
      code: `const items = [
  { label: "Home", href: "#" },
  { label: "Components", href: "#" },
  { label: "Breadcrumb" },
];

return div({ class: "flex flex-col gap-4" }, [
  Breadcrumb({ items }),
  Breadcrumb({ items, separator: "›" }),
  Breadcrumb({ items, separator: "/" }),
]);`,
    },
    {
      id: "deep",
      label: "Deep path",
      code: `return Breadcrumb({
  items: [
    { label: "Home", href: "#" },
    { label: "Docs", href: "#" },
    { label: "Components", href: "#" },
    { label: "Navigation", href: "#" },
    { label: "Breadcrumb" },
  ],
});`,
    },
  ],
  props: [
    { name: "items", type: "BreadcrumbItem[]", description: "One entry per crumb; the last one is marked as the current page.", of: [
        { name: "label", type: "Child", description: "Crumb content." },
        { name: "href", type: "string", description: "Link target; omit for the trailing (current) crumb." },
      ] },
    { name: "separator", type: "Child", default: "chevron", description: "Separator between items." },
  ],
};
