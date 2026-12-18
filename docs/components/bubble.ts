import type { ComponentPage } from "../page.ts";

export const bubblePage: ComponentPage = {
  id: "bubble",
  title: "Bubble",
  description:
    "Message surface with emphasis and semantic variants and reactions anchored to the border.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `const variants = [
  "default",
  "secondary",
  "muted",
  "tinted",
  "outline",
  "ghost",
  "info",
  "success",
  "warning",
  "error",
];

return div({ class: "flex flex-wrap items-center gap-2" },
  variants.map((variant) => Bubble({ variant }, variant)),
);`,
    },
    {
      id: "reactions",
      label: "Reactions",
      code: `return div({ class: "flex flex-col gap-8 items-start w-full", style: "max-width:24rem;" }, [
  Bubble({ variant: "secondary", reactions: span("👍 2") }, "Have you checked the log?"),
  Bubble({ variant: "tinted", align: "end", reactions: [span("🎉 1"), span("✨ 3")] }, "Looks fixed to me!"),
]);`,
    },
    {
      id: "conversation",
      label: "Conversation",
      code: `return BubbleGroup({ class: "w-full", style: "max-width:24rem;" }, [
  Bubble({ variant: "secondary" }, "Did you deploy?"),
  Bubble({ variant: "secondary" }, "The build is green."),
  Bubble({ align: "end" }, "Great, thanks!"),
  Bubble({ align: "end", variant: "tinted" }, "Shipping it now."),
]);`,
    },
  ],
  props: [
    { name: "variant", type: '"default" | "secondary" | "muted" | "tinted" | "outline" | "ghost" | "info" | "success" | "warning" | "error"', default: '"default"', description: "Visual emphasis of the bubble." },
    { name: "align", type: '"start" | "end" | (() => …)', default: '"start"', description: "Alignment relative to the conversation." },
    { name: "reactions", type: "Child | Child[]", description: "Reaction chips anchored to the bubble border." },
    { name: "children", type: "Child | Child[]", description: "Bubble content." },
    { name: "BubbleGroup", type: "wrapper", description: "Stacks consecutive bubbles ({ class? }, children)." },
  ],
};
