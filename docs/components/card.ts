import type { ComponentPage } from "../page.ts";

export const cardPage: ComponentPage = {
  id: "card",
  title: "Card",
  description: "Container with optional header, body, and footer.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card } from "sigproui";

return div({ class: "max-w-80" }, [
  Card({
    title: "Pro plan",
    description: "Full access to all features.",
    footer: [
      Button({ variant: "outline", size: "sm" }, "Change plan"),
      Button({ size: "sm" }, "Subscribe"),
    ],
  }, p("Monthly billing, cancel anytime.")),
]);`,
    },
    {
      id: "sections",
      label: "Sections",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card } from "sigproui";

return div({ class: "flex flex-wrap items-start gap-4" }, [
  Card({
    title: "With header",
    description: "Title and description.",
  }, p("Body content.")),
  Card({
    title: "Footer actions",
    footer: [
      Button({ variant: "outline", size: "sm" }, "Cancel"),
      Button({ size: "sm" }, "Save"),
    ],
  }, p("Body with footer.")),
  Card({}, p("Body-only card.")),
]);`,
    },
    {
      id: "plans",
      label: "Plan comparison",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card } from "sigproui";

return div({ class: "flex flex-wrap items-start gap-4" }, [
  Card({
    title: "Free plan",
    description: "To try SigPro.",
    footer: Button({ variant: "outline", size: "sm" }, "Choose Free"),
  }, p("1 project · community")),
  Card({
    title: "Pro plan",
    description: "Full access.",
    footer: Button({ size: "sm" }, "Choose Pro"),
  }, p("Unlimited projects · support")),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Card body rendered between the header (title/description) and footer; passed positionally.",
  },
  props: [
    { name: "title / description", type: "Child", description: "Card header." },
    { name: "footer", type: "Child | Child[]", description: "Footer with actions." },
  ],
};
