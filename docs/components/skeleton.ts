import type { ComponentPage } from "../page.ts";

export const skeletonPage: ComponentPage = {
  id: "skeleton",
  title: "Skeleton",
  description: "Loading placeholder with pulse animation.",
  demos: [
    {
      id: "blocks",
      label: "Blocks",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Skeleton } from "sigproui";

return div({ class: "flex flex-col gap-2" }, [
  Skeleton({ style: { width: "12rem", height: "1rem" } }),
  Skeleton({ style: { width: "18rem", height: "1rem" } }),
  Skeleton({ style: { width: "100%", height: "4rem" } }),
]);`,
    },
    {
      id: "card",
      label: "Card placeholder",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Skeleton } from "sigproui";

return div({ class: "flex items-start gap-3" }, [
  Skeleton({ style: { width: "3rem", height: "3rem", borderRadius: "999px" } }),
  div({ class: "flex flex-col gap-2" }, [
    Skeleton({ style: { width: "10rem", height: "0.9rem" } }),
    Skeleton({ style: { width: "14rem", height: "0.9rem" } }),
    Skeleton({ style: { width: "8rem", height: "0.9rem" } }),
  ]),
]);`,
    },
  ],
  props: [
    { name: "style", type: "object | (() => object)", description: "Dimensions and shape of the placeholder." },
  ],
};
