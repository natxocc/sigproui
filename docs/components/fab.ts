import type { ComponentPage } from "../page.ts";

export const fabPage: ComponentPage = {
  id: "fab",
  title: "Fab",
  isNew: true,
  description:
    "Floating action button — the circular arrow-button primitive. ScrollTop and Chat's jump-to-latest are built on it; use Fab directly for your own floating actions.",
  demos: [
    {
      id: "overview",
      label: "Overview",
      code: `// Fab has no position of its own — place it with a class or inline styles.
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
      code: `// Position is up to you: absolute inside a container (the pattern Chat uses
// for its jump button), fixed to the viewport (ScrollTop), or inline.
return div({ class: "flex flex-col gap-3 w-full" }, [
  div({ style: { position: "relative", height: "8rem", border: "1px dashed var(--border)", borderRadius: "var(--radius)" } }, [
    p({ style: { padding: "0.75rem", margin: "0" } }, "A relative container with an absolutely-positioned Fab inside."),
    Fab({ direction: "down", label: "Inside the box", style: { position: "absolute", right: "0.75rem", bottom: "0.75rem" } }),
  ]),
  p({ class: "demo-desc" }, "ScrollTop is the same primitive with position: fixed at the viewport corner — see its page for the scroll-aware version."),
]);`,
    },
  ],
  props: [
    { name: "direction", type: '"up" | "down" | (() => …)', default: '"up"', description: "Arrow direction." },
    { name: "visible", type: "boolean | (() => boolean)", default: "true", description: "Show/hide with a fade + slide transition. Hidden fabs are removed from the accessibility tree and tab order." },
    { name: "label", type: "string | (() => string)", description: "Accessible name (aria-label). Provide one, or text children, for a11y." },
  ],
};