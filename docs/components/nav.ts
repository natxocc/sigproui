import type { ComponentPage } from "../page.ts";

export const navPage: ComponentPage = {
  id: "nav",
  title: "Nav",
  description:
    "Flexible top bar wrapper. Put whatever components you want in start, center and end. Scroll-aware by default: sticky on, compacts once scrolled and shows a reading-progress line along its bottom edge.",
  demos: [
    {
      id: "basic",
      label: "Basic layout",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Nav } from "sigproui";

const page = signal("home");

return div({ class: "flex flex-col gap-3 w-full" }, [
  Nav({
    start: span({ class: "font-bold" }, "sigproui"),
    center: [
      Button({ variant: "ghost", size: "sm", onclick: () => page("home") }, "Home"),
      Button({ variant: "ghost", size: "sm", onclick: () => page("components") }, "Components"),
      Button({ variant: "ghost", size: "sm", onclick: () => page("docs") }, "Docs"),
    ],
    end: [
      Button({ variant: "ghost", size: "sm" }, "Sign in"),
      Button({ size: "sm" }, "Get started"),
    ],
  }),
  p({ class: "demo-desc" }, () => "page = " + page()),
]);`,
    },
    {
      id: "custom",
      label: "Custom content",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, Nav } from "sigproui";

return Nav({
  start: [span({ class: "font-bold" }, "Acme"), " · docs"],
  end: Avatar({ text: "NC", size: "sm" }),
});`,
    },
    {
      id: "progress-box",
      label: "Inner scroller",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Nav } from "sigproui";

// Scroll-aware by default: once scrolled, the bar compacts and a reading-progress
// line runs along its bottom edge. Here the scroll happens inside an inner box.
return div({ class: "flex flex-col gap-3 w-full" }, [
  p({ class: "demo-desc" }, "Scroll inside the dashed box — past ~16px the bar compacts and the line tracks progress."),
  div({ style: "height:18rem; overflow:auto; border:1px dashed var(--border); border-radius:var(--radius);" }, [
    Nav({
      start: span({ class: "font-bold" }, "sigproui"),
      end: Button({ size: "sm" }, "Action"),
    }),
    ...Array.from({ length: 30 }, (_, i) => p({ style: "padding:0 1rem;" }, "Filler line " + (i + 1) + " — keep scrolling.")),
  ]),
]);`,
    },
    {
      id: "progress-page",
      label: "Page scroll",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Nav } from "sigproui";

// Same default behavior, but tracking the window scroll instead of an inner scroller.
return div({ class: "flex flex-col gap-3 w-full" }, [
  Nav({
    start: span({ class: "font-bold" }, "sigproui"),
    end: Button({ size: "sm" }, "Action"),
  }),
  p({ class: "demo-desc" }, "Scroll the page — the bar compacts and the line under it tracks reading progress."),
  ...Array.from({ length: 30 }, (_, i) => p({}, "Filler line " + (i + 1) + " — keep scrolling.")),
]);`,
    },
  ],
  props: [
    { name: "start / center / end", type: "Child | Child[]", description: "Content placed on the left, middle and right of the bar." },
    { name: "sticky", type: "boolean", default: "true", description: "Keeps the bar fixed to the top while scrolling. The scroll-aware compact state and progress line are always on; this only controls stickiness." },
  ],
};
