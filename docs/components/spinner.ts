import type { ComponentPage } from "../page.ts";

export const spinnerPage: ComponentPage = {
  id: "spinner",
  title: "Spinner",
  description:
    "Loading indicator with three sizes, useful inside buttons or badges. The typing variant renders the classic bouncing dots for chat.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Spinner } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-4" }, [
  Spinner({ size: "sm" }),
  Spinner(),
  Spinner({ size: "lg" }),
]);`,
    },
    {
      id: "typing",
      label: "Typing variant",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Spinner } from "sigproui";

// Spinner({ variant: "typing" }) renders three bouncing dots — the chat
// "someone is typing…" indicator. The label stays accessible-only; compose
// visible text next to it if you want one.
return div({ class: "flex flex-col gap-3 items-start" }, [
  div({ class: "flex flex-wrap items-center gap-4" }, [
    Spinner({ variant: "typing", size: "sm" }),
    Spinner({ variant: "typing" }),
    Spinner({ variant: "typing", size: "lg" }),
  ]),
  div({ class: "flex items-center gap-2", style: "color:var(--muted-foreground);" }, [
    Spinner({ variant: "typing", label: "Ana is typing…" }),
    span("Ana is typing…"),
  ]),
]);`,
    },
    {
      id: "inline",
      label: "Inside components",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Spinner, Tag } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({ disabled: true }, [Spinner({ size: "sm" }), "Processing…"]),
  Tag({ variant: "secondary" }, [Spinner({ size: "sm" }), " Syncing"]),
]);`,
    },
  ],
  props: [
    { name: "size", type: '"sm" | "default" | "lg"', description: "Size of the indicator." },
    { name: "variant", type: '"default" | "typing"', default: '"default"', description: "\"default\" draws the spinning arc; \"typing\" the three bouncing dots (scales with size)." },
    { name: "label", type: "string | (() => string)", default: '"Loading"', description: "Accessible name announced to screen readers." },
  ],
};
