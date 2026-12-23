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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Aura, Card } from "sigproui";

return div({ class: "flex flex-wrap gap-8 p-2" }, [
  Aura(Card(p("Default aura"))),
  Aura({ variant: "glow" }, Card(p("Glow aura"))),
  Aura({ variant: "dual" }, Card(p("Dual aura"))),
  Aura({ variant: "flash" }, Card(p("Flash aura"))),
]);`,
    },
    {
      id: "controls",
      label: "Controls",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Aura, Button, Input } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-8 p-2" }, [
  Aura(Button("Highlight me")),
  div({ class: "w-64" }, [
    Aura({ variant: "glow" }, Input({ placeholder: "Email address" })),
  ]),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Aura, Card } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-8 p-2" }, [
  Aura({ size: "sm" }, Card(p("Small aura"))),
  Aura(Card(p("Default aura"))),
  Aura({ size: "lg" }, Card(p("Large aura"))),
]);`,
    },
    {
      id: "colors",
      label: "Colors",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Aura, Card } from "sigproui";

return div({ class: "flex flex-wrap gap-8 p-2" }, [
  Aura({ variant: "glow", style: "color: var(--primary)" }, Card(p("Primary aura"))),
  Aura({ variant: "glow", style: "color: var(--success)" }, Card(p("Success aura"))),
  Aura({ variant: "glow", style: "color: var(--error)" }, Card(p("Error aura"))),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Element(s) wrapped by the light frame; the frame radius follows cards, alerts, buttons and inputs. Passed positionally after the props object.",
  },
  props: [
    { name: "variant", type: '"default" | "glow" | "dual" | "flash"', default: '"default"', description:
        "Rotating beam (default), pulsing radial glow, two opposite beams, or a hard-blinking frame (flash, for alarms/attention). The blink rhythm follows --sp-aura-duration." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Thickness of the light frame." },
  ],
};
