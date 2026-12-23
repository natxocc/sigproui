import type { ComponentPage } from "../page.ts";

export const scrollTopPage: ComponentPage = {
  id: "scroll-top",
  title: "ScrollTop",
  description:
    "Back-to-top button that appears after scrolling past a threshold. Alias for Fab({ scrollTop: threshold }) — prefer Fab's scrollTop mode directly for new code.",
  demos: [
    {
      id: "basic",
      label: "Back to top",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { ScrollTop } from "sigproui";

return div({ class: "flex flex-col gap-3 w-full" }, [
  ScrollTop({ threshold: 400 }),
  p({ class: "demo-desc" }, "Scroll the page down past 400px — the button fades in at the bottom-right corner."),
  ...Array.from({ length: 25 }, (_, i) => p({}, "Filler line " + (i + 1) + " — keep scrolling.")),
]);`,
    },
  ],
  props: [
    { name: "threshold", type: "number", default: "400", description: "Scroll position (px) at which the button appears." },
    { name: "class / style…", type: "DOM attributes", description: "Any other attribute is forwarded to the underlying Fab." },
  ],
};
