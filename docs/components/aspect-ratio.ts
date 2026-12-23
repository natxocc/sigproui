import type { ComponentPage } from "../page.ts";

export const aspectRatioPage: ComponentPage = {
  id: "aspect-ratio",
  title: "AspectRatio",
  description: "Container with a fixed aspect ratio.",
  demos: [
    {
      id: "ratios",
      label: "Ratios",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { AspectRatio } from "sigproui";

const ratios = [
  ["16 / 9", 16 / 9],
  ["4 / 3", 4 / 3],
  ["1 / 1", 1],
  ["21 / 9", 21 / 9],
];

return div({ class: "flex flex-wrap gap-4" },
  ratios.map(([label, ratio]) =>
    div({ style: "width: 12rem" }, [
      AspectRatio({ ratio },
        div({
          style: "width:100%; height:100%; display:grid; place-items:center; background:var(--muted); color:var(--muted-foreground); font-size:.8rem;",
        }, label),
      ),
    ]),
  ),
);`,
    },
    {
      id: "image",
      label: "Image",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { AspectRatio } from "sigproui";

return div({ style: "width: 20rem" }, [
  AspectRatio({ ratio: 16 / 9 },
    img({
      src: "https://picsum.photos/640/360",
      alt: "Landscape",
      style: "width:100%; height:100%; object-fit:cover;",
    }),
  ),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Element kept at the fixed ratio (image, video, placeholder or any component); passed positionally.",
  },
  props: [
    { name: "ratio", type: "number", default: "16 / 9", description: "Width divided by height." },
  ],
};
