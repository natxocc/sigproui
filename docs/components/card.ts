import { Button, Card } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const cardProps = (v: Record<string, string>): Record<string, unknown> => ({
  title: "Pro plan",
  ...(v.description === "true"
    ? { description: "Full access to all features." }
    : {}),
  content: p("Monthly billing, cancel anytime."),
  ...(v.footer === "true"
    ? {
        footer: [
          Button({ variant: "outline", size: "sm" }, "Change plan"),
          Button({ size: "sm" }, "Subscribe"),
        ],
      }
    : {}),
});

export const cardPage: ComponentPage = {
  id: "card",
  title: "Card",
  description: "Container with optional header, body, and footer.",
  playground: {
    options: [
      {
        id: "description",
        label: "Description",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      },
      {
        id: "footer",
        label: "Footer",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      },
    ],
    render: (v) => div({ class: "max-w-80" }, [Card(cardProps(v))]),
    code: (v) =>
      `Card(${propsCode({ ...cardProps(v), content: 'p("…")', footer: v.footer === "true" ? "[Button(…), Button(…)]" : undefined })})`,
  },
  examples: [
    {
      title: "Plan comparison",
      code: `Card({
  title: "Free plan",
  description: "To try SigPro.",
  content: p("1 project · community"),
  footer: Button({ variant: "outline", size: "sm" }, "Choose Free"),
})`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Card({
          title: "Free plan",
          description: "To try SigPro.",
          content: p("1 project · community"),
          footer: Button({ variant: "outline", size: "sm" }, "Choose Free"),
        }),
        Card({
          title: "Pro plan",
          description: "Full access.",
          content: p("Unlimited projects · support"),
          footer: Button({ size: "sm" }, "Choose Pro"),
        }),
      ]),
    },
  ],
  options: [
    {
      name: "title / description",
      type: "Child",
      description: "Card header.",
    },
    {
      name: "content",
      type: "Child | Child[]",
      description: "Body; ignored if you pass positional children.",
    },
    {
      name: "footer",
      type: "Child | Child[]",
      description: "Footer with actions.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
