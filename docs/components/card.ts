import { Button, Card } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const cardProps = (v: Record<string, string>): Record<string, unknown> => ({
  title: "Pro plan",
  ...(v.description === "true"
    ? { description: "Full access to all features." }
    : {}),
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
    render: (v) =>
      div({ class: "max-w-80" }, [
        Card(cardProps(v), p("Monthly billing, cancel anytime.")),
      ]),
    code: (v) =>
      `Card(${propsCode({ ...cardProps(v), footer: v.footer === "true" ? "[Button(…), Button(…)]" : undefined })}, p("…"))`,
  },
  examples: [
    {
      title: "Plan comparison",
      code: `Card({
  title: "Free plan",
  description: "To try SigPro.",
  footer: Button({ variant: "outline", size: "sm" }, "Choose Free"),
}, p("1 project · community"))`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Card(
          {
            title: "Free plan",
            description: "To try SigPro.",
            footer: Button({ variant: "outline", size: "sm" }, "Choose Free"),
          },
          p("1 project · community"),
        ),
        Card(
          {
            title: "Pro plan",
            description: "Full access.",
            footer: Button({ size: "sm" }, "Choose Pro"),
          },
          p("Unlimited projects · support"),
        ),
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
      name: "children (positional)",
      type: "Child | Child[]",
      description: "Body; passed after the props object.",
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
