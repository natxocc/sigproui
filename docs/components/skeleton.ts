import { Skeleton } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const skeletonPage: ComponentPage = {
  id: "skeleton",
  title: "Skeleton",
  description: "Loading placeholder with pulse animation.",
  examples: [
    {
      title: "Blocks",
      code: `Skeleton({ style: { width: "12rem", height: "1rem" } })
Skeleton({ style: { width: "18rem", height: "1rem" } })
Skeleton({ style: { width: "100%", height: "4rem" } })`,
      element: div({ class: "flex flex-col gap-2" }, [
        Skeleton({ style: { width: "12rem", height: "1rem" } }),
        Skeleton({ style: { width: "18rem", height: "1rem" } }),
        Skeleton({ style: { width: "100%", height: "4rem" } }),
      ]),
    },
  ],
  options: [
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
    {
      name: "style",
      type: "object | (() => object)",
      description: "Dimensions and shape of the placeholder.",
    },
  ],
};
