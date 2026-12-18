import type { ComponentPage } from "../page.ts";

export const auraPage: ComponentPage = {
  id: "aura",
  title: "Aura",
  description:
    "A beam of light that wraps any element — a card, a button, an input — to highlight it. The light follows currentColor.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `return div({ class: "flex flex-wrap gap-8 p-2" }, [
  Aura(Card(p("Default aura"))),
  Aura({ variant: "glow" }, Card(p("Glow aura"))),
  Aura({ variant: "dual" }, Card(p("Dual aura"))),
]);`,
    },
    {
      id: "controls",
      label: "Controls",
      code: `return div({ class: "flex flex-wrap items-center gap-8 p-2" }, [
  Aura(Button("Highlight me")),
  div({ class: "w-64" }, [
    Aura({ variant: "glow" }, Input({ placeholder: "Email address" })),
  ]),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `return div({ class: "flex flex-wrap items-center gap-8 p-2" }, [
  Aura({ size: "sm" }, Card(p("Small aura"))),
  Aura(Card(p("Default aura"))),
  Aura({ size: "lg" }, Card(p("Large aura"))),
]);`,
    },
    {
      id: "colors",
      label: "Colors",
      code: `return div({ class: "flex flex-wrap gap-8 p-2" }, [
  Aura({ variant: "glow", style: "color: var(--primary)" }, Card(p("Primary aura"))),
  Aura({ variant: "glow", style: "color: var(--success)" }, Card(p("Success aura"))),
  Aura({ variant: "glow", style: "color: var(--error)" }, Card(p("Error aura"))),
]);`,
    },
  ],
  props: [
    { name: "variant", type: '"default" | "glow" | "dual"', default: '"default"', description:
        "Rotating beam (default), pulsing radial glow, or two opposite beams." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Thickness of the light frame." },
    { name: "children", type: "Child | Child[]", description:
        "The wrapped element(s), positional or via props. The frame radius follows cards, alerts, buttons and inputs." },
  ],
};
