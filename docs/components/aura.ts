import { Aura, Button, Card, Input } from "../../src/index.ts";
import type { AuraProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const auraProps = (v: Record<string, string>): AuraProps => ({
  ...(v.variant && v.variant !== "default" ? { variant: v.variant } : {}),
  ...(v.size && v.size !== "md" ? { size: v.size } : {}),
}) as AuraProps;

const wrapped = (v: Record<string, string>) => {
  if (v.wraps === "button") return Button({}, "Highlight me");
  if (v.wraps === "input") return Input({ placeholder: "Email address" });
  return Card({ content: p("This card has aura") });
};

const wrappedCode = (v: Record<string, string>): string =>
  v.wraps === "button"
    ? 'Button({}, "Highlight me")'
    : v.wraps === "input"
      ? 'Input({ placeholder: "Email address" })'
      : 'Card({ content: p("This card has aura") })';

export const auraPage: ComponentPage = {
  id: "aura",
  title: "Aura",
  description:
    "A beam of light that wraps any element — a card, a button, an input — to highlight it. The light follows currentColor.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [
          { value: "default" },
          { value: "glow" },
          { value: "dual" },
        ],
        hint: "Default rotates a single beam; dual shows two opposite beams; glow pulses a radial light instead.",
      },
      {
        id: "size",
        label: "Size",
        default: "md",
        values: [
          { value: "xs" },
          { value: "sm" },
          { value: "md" },
          { value: "lg" },
          { value: "xl" },
        ],
        hint: "Thickness of the light frame around the element.",
      },
      {
        id: "wraps",
        label: "Wraps",
        values: [
          { value: "card" },
          { value: "button" },
          { value: "input" },
        ],
        hint: "Any element can go inside; the frame radius follows cards, buttons and inputs automatically.",
      },
    ],
    render: (v) =>
      v.wraps === "input"
        ? div({ class: "w-64" }, [Aura(auraProps(v), wrapped(v))])
        : Aura(auraProps(v), wrapped(v)),
    code: (v) => {
      const props = propsCode(auraProps(v) as Record<string, unknown>);
      return props
        ? `Aura(${props}, ${wrappedCode(v)})`
        : `Aura({}, ${wrappedCode(v)})`;
    },
  },
  examples: [
    {
      title: "Styles",
      description:
        "The default rotating beam, a pulsing glow, and a double beam. Set color on the Aura to retint the light.",
      code: `Aura({}, Card({ content: p("This card has aura") }))
Aura({ variant: "glow" }, Card({ content: p("This card has glow aura") }))
Aura({ variant: "dual" }, Card({ content: p("This card has dual aura") }))`,
      element: div({ class: "flex flex-wrap gap-8 p-2" }, [
        Aura({}, Card({ content: p("This card has aura") })),
        Aura({ variant: "glow" }, Card({ content: p("This card has glow aura") })),
        Aura({ variant: "dual" }, Card({ content: p("This card has dual aura") })),
      ]),
    },
    {
      title: "On a button and an input",
      description: "The same frame works around controls, matching their own radius.",
      code: `Aura({}, Button({}, "Highlight me"))
Aura({ variant: "glow" }, Input({ placeholder: "Email address" }))`,
      element: div({ class: "flex flex-wrap items-center gap-8 p-2" }, [
        Aura({}, Button({}, "Highlight me")),
        div({ class: "w-56" }, [
          Aura({ variant: "glow" }, Input({ placeholder: "Email address" })),
        ]),
      ]),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "glow" | "dual"',
      default: '"default"',
      description:
        "Rotating beam (default), pulsing radial glow, or two opposite beams.",
    },
    {
      name: "size",
      type: '"xs" | "sm" | "md" | "lg" | "xl"',
      default: '"md"',
      description: "Thickness of the light frame.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description:
        "The wrapped element(s), positional or via props. The frame radius follows cards, alerts, buttons and inputs.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
