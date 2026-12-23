import type { ComponentPage } from "../page.ts";

export const fabPage: ComponentPage = {
  id: "fab",
  title: "Fab",
  description:
    "Floating action button — the circular arrow-button primitive. Use it for custom floating actions or as a scroll-aware back-to-top button with `scrollTop`.",
  demos: [
    {
      id: "overview",
      label: "Overview",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Badge, Button, Fab } from "sigproui";

// Fab has no position of its own — place it with a class or inline styles.
const show = signal(true);
const n = signal(0);

return div({ class: "flex flex-col gap-3 items-start" }, [
  div({ class: "flex flex-wrap items-center gap-4" }, [
    Fab({ direction: "up", label: "Up arrow" }),
    Fab({ direction: "down", label: "Down arrow" }),
    Badge(
      { value: () => n(), variant: "error" },
      Fab({ direction: "down", label: "Increment the badge counter", onclick: () => n(n() + 1) }),
    ),
    Button({ size: "sm", variant: "outline", onclick: () => show(!show()) }, "Toggle visibility"),
  ]),
  Fab({ visible: show, label: "Controlled by the toggle above" }),
  p({ class: "demo-desc" }, "visible drives a fade + slide transition (hidden fabs leave the tab order). Children can carry extra content — here a Badge count wrapped around the button."),
]);`,
    },
    {
      id: "positioning",
      label: "Positioning",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Fab } from "sigproui";

// Position is up to you: absolute inside a container, fixed to the viewport
// (scrollTop mode), or inline.
return div({ class: "flex flex-col gap-3 w-full" }, [
  div({ style: { position: "relative", height: "8rem", border: "1px dashed var(--border)", borderRadius: "var(--radius)" } }, [
    p({ style: { padding: "0.75rem", margin: "0" } }, "A relative container with an absolutely-positioned Fab inside."),
    Fab({ direction: "down", label: "Inside the box", style: { position: "absolute", right: "0.75rem", bottom: "0.75rem" } }),
  ]),
  p({ class: "demo-desc" }, "scrollTop mode docks the same Fab to the viewport corner — see the Back to top demo."),
]);`,
    },
    {
      id: "scroll-top",
      label: "Back to top",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Fab } from "sigproui";

// scrollTop turns Fab into a scroll-aware back-to-top button:
// true uses the default 400px threshold, a number sets a custom one.
// It tracks the window and any scrollable container that holds the Fab,
// and smooth-scrolls that scroller to top on click.
return div({ class: "flex flex-col gap-3 w-full" }, [
  Fab({ scrollTop: 400 }),
  p({ class: "demo-desc" }, "Scroll the page down past 400px — the button fades in at the bottom-right corner."),
  ...Array.from({ length: 25 }, (_, i) => p({}, "Filler line " + (i + 1) + " — keep scrolling.")),
]);`,
    },
    {
      id: "scroll-top-custom",
      label: "Custom threshold & position",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Fab } from "sigproui";

// A numeric scrollTop is the threshold in px; style (or class) overrides
// the default bottom-right docking.
return div({ class: "flex flex-col gap-3 w-full" }, [
  Fab({ scrollTop: 800, style: { right: "5rem", bottom: "3rem" } }),
  p({ class: "demo-desc" }, "Same button with threshold 800 and a custom position — scroll the page past 800px."),
  ...Array.from({ length: 25 }, (_, i) => p({}, "Filler line " + (i + 1) + " — keep scrolling.")),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Extra content rendered inside the button after the arrow (e.g. a badge or counter); passed positionally.",
  },
  props: [
    { name: "direction", type: '"up" | "down" | (() => …)', default: '"up"', description: "Arrow direction. Ignored in scrollTop mode (always up)." },
    { name: "visible", type: "boolean | (() => boolean)", default: "true", description: "Show/hide with a fade + slide transition. Hidden fabs are removed from the accessibility tree and tab order." },
    { name: "scrollTop", type: "boolean | number", default: "false", description: "Back-to-top mode. true reveals the button after 400px; a number sets a custom threshold in px. Tracks window or containing scroller, docks fixed at the bottom-right, and smooth-scrolls to top on click." },
    { name: "label", type: "string | (() => string)", description: "Accessible name (aria-label). Defaults to \"Back to top\" in scrollTop mode; provide one or text children for other fabs." },
  ],
};
