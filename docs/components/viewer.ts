import type { ComponentPage } from "../page.ts";

export const viewerPage: ComponentPage = {
  id: "viewer",
  title: "Viewer",
  description:
    "Image lightbox: navigate with arrows, keys or swipe; click the image to zoom in/out (plus wheel, pinch, drag-to-pan), rotate and download.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Viewer } from "sigproui";

const open = signal(false);
const images = [
  "https://picsum.photos/id/1015/1200/800",
  "https://picsum.photos/id/1016/1200/800",
  "https://picsum.photos/id/1018/1200/800",
];

return div([
  Button({ onclick: () => open(true) }, "Open gallery"),
  Viewer({ images, open, onOpenChange: (v) => open(v) }),
]);`,
    },
    {
      id: "captions",
      label: "Captions & controlled index",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Viewer } from "sigproui";

const open = signal(false);
const index = signal(0);
const images = [
  { src: "https://picsum.photos/id/1015/1200/800", alt: "River", caption: "River between mountains" },
  { src: "https://picsum.photos/id/1025/1200/800", alt: "Dog", caption: "Pug wrapped in a blanket" },
  { src: "https://picsum.photos/id/1084/1200/800", alt: "Walrus", caption: "Walrus at the beach" },
];

return div([
  p(\`Currently at index \${index()}\`),
  Button({ onclick: () => open(true) }, "Open gallery"),
  Viewer({
    images,
    open,
    onOpenChange: (v) => open(v),
    index,
    onIndexChange: (i) => index(i),
  }),
]);`,
    },
  ],
  props: [
    {
      name: "images",
      type: "(string | ViewerImage)[] | (() => …)",
      description: "Image list: plain src strings or objects.",
      of: [
        { name: "src", type: "string", description: "Image URL." },
        { name: "alt", type: "string", description: "Alternative text (also used as download filename)." },
        { name: "caption", type: "string", description: "Caption shown below the image." },
      ],
    },
    { name: "open", type: "boolean | (() => boolean)", description: "Open state, usually a signal." },
    { name: "index", type: "number | (() => number)", description: "Controlled index of the shown image; wraps around." },
    { name: "class", type: "string | (() => string)", description: "Extra class for the overlay root." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when opening or closing." },
    { name: "onIndexChange", type: "(index: number) => void", description: "Called when the shown image changes." },
  ],
};