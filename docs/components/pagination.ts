import type { ComponentPage } from "../page.ts";

export const paginationPage: ComponentPage = {
  id: "pagination",
  title: "Pagination",
  description: "Pagination with a window of pages.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Pagination } from "sigproui";

const page = signal(3);

return div({ class: "flex flex-col gap-3 items-center" }, [
  Pagination({
    page,
    pageCount: 12,
    onPageChange: (p) => page(p),
  }),
  p({ class: "demo-desc" }, () => "page = " + page() + " / 12"),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Pagination } from "sigproui";

const page = signal(3);

return div({ class: "flex flex-col gap-3 items-center" }, [
  Pagination({ page, pageCount: 12, size: "sm", onPageChange: (p) => page(p) }),
  Pagination({ page, pageCount: 12, onPageChange: (p) => page(p) }),
  Pagination({ page, pageCount: 12, size: "lg", onPageChange: (p) => page(p) }),
]);`,
    },
    {
      id: "siblings",
      label: "Siblings",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Pagination } from "sigproui";

const page = signal(6);

return div({ class: "flex flex-col gap-3 items-center" }, [
  Pagination({ page, pageCount: 12, siblings: 0, onPageChange: (p) => page(p) }),
  Pagination({ page, pageCount: 12, siblings: 1, onPageChange: (p) => page(p) }),
  Pagination({ page, pageCount: 12, siblings: 2, onPageChange: (p) => page(p) }),
]);`,
    },
  ],
  props: [
    { name: "page", type: "number | (() => number)", description: "Current page (reactive getter or value)." },
    { name: "pageCount", type: "number", description: "Total number of pages (>= 1)." },
    { name: "siblings", type: "number", default: "1", description: "Numbers visible next to the active page." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Height and typography of the controls. Omit for the standard size." },
  ],
  events: [
    { name: "onPageChange", type: "(page: number) => void", description: "Called when navigating." },
  ],
};
