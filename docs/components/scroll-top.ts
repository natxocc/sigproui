import type { ComponentPage } from "../page.ts";

export const scrollTopPage: ComponentPage = {
  id: "scroll-top",
  title: "ScrollTop",
  isNew: true,
  description:
    "Floating back-to-top button. Appears (fade + slide) once the page is scrolled past a threshold and smooth-scrolls to the top on click.",
  demos: [
    {
      id: "basic",
      label: "Default",
      code: `// Zero-config: appears after ~400px of window scroll, floats bottom-right.
return div({ class: "flex flex-col gap-3 w-full" }, [
  ScrollTop(),
  p({ class: "demo-desc" }, "Scroll the page down past 400px — the button fades in at the bottom-right corner."),
  ...Array.from({ length: 25 }, (_, i) => p({}, "Filler line " + (i + 1) + " — keep scrolling.")),
]);`,
    },
    {
      id: "custom",
      label: "Custom threshold & position",
      code: `// threshold and native attrs/styles pass through via ...rest.
return div({ class: "flex flex-col gap-3 w-full" }, [
  ScrollTop({ threshold: 800, style: { right: "5rem", bottom: "3rem" } }),
  p({ class: "demo-desc" }, "Same button with threshold: 800 and a custom position — scroll the page past 800px."),
  ...Array.from({ length: 25 }, (_, i) => p({}, "Filler line " + (i + 1) + " — keep scrolling.")),
]);`,
    },
  ],
  props: [
    { name: "threshold", type: "number", default: "400", description: "Scroll position (px) at which the button appears. Tracks window scroll and any scrollable container that contains the button." },
  ],
};