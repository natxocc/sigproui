import type { ComponentPage } from "../page.ts";

export const breadcrumbPage: ComponentPage = {
  id: "breadcrumb",
  title: "Breadcrumb",
  description: "Hierarchical navigation path.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { Breadcrumb } from "sigproui";

return Breadcrumb({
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Breadcrumb } from "sigproui";

const items = [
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
      id: "navigation",
      label: "SPA navigation",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Breadcrumb } from "sigproui";

const section = signal("Reports");

return div({ class: "flex flex-col gap-2" }, [
  Breadcrumb({
    items: [
      { label: "Home", href: "#home" },
      { label: "Files", href: "#files" },
      { label: "Reports" },
    ],
    onNavigate: (item, index, event) => {
      // Call preventDefault() to handle navigation yourself (SPA router,
      // signal state…) instead of following the link. Ctrl/Cmd/Shift/Alt
      // clicks are left to the browser.
      event.preventDefault();
      section(String(item.label));
    },
  }),
  p({ class: "demo-desc" }, () => "Current section: " + section()),
]);`,
    },
    {
      id: "deep",
      label: "Deep path",
      code: `// import { Breadcrumb } from "sigproui";

return Breadcrumb({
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
  content: {
    type: "—",
    description:
      "Breadcrumb renders the trail from `items`; it takes no positional content.",
  },
  props: [
    { name: "items", type: "BreadcrumbItem[]", description: "One entry per crumb; the last one is marked as the current page.", of: [
        { name: "label", type: "Child", description: "Crumb content." },
        { name: "href", type: "string", description: "Link target; omit for the trailing (current) crumb." },
      ] },
    { name: "separator", type: "Child", default: "chevron", description: "Separator between items." },
  ],
  events: [
    { name: "onNavigate", type: "(item: BreadcrumbItem, index: number, event: MouseEvent) => void", description: "Called when a navigable crumb (with href, not the last one) is activated. Call event.preventDefault() to handle SPA navigation yourself; modified clicks (Ctrl/Cmd/Shift/Alt) stay native." },
  ],
};
