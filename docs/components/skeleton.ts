import { Skeleton } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const skeletonPage: ComponentPage = {
  id: "skeleton",
  title: "Skeleton",
  description: "Placeholder de carga con animación pulse.",
  examples: [
    {
      title: "Bloques",
      code: `Skeleton({ style: { width: "12rem", height: "1rem" } })
Skeleton({ style: { width: "18rem", height: "1rem" } })
Skeleton({ style: { width: "100%", height: "4rem" } })`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-2" }, [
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
      description: "Clases extra; se combinan con las internas.",
    },
    {
      name: "style",
      type: "object | (() => object)",
      description: "Dimensiones y forma del placeholder.",
    },
  ],
};
