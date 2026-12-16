import { Accordion } from "../../src/index.ts";
import type { AccordionProps, AccordionSize } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  {
    value: "q1",
    title: "What is SigPro?",
    content: p("A reactive framework in vanilla JS, with no mandatory build."),
  },
  {
    value: "q2",
    title: "And sigproui?",
    content: p("The component catalog built on its reactivity."),
  },
  {
    value: "q3",
    title: "Disabled section",
    content: p("You shouldn't be able to open me."),
    disabled: true,
  },
];

const accordionProps = (v: Record<string, string>): AccordionProps =>
  ({
    type: v.type,
    collapsible: v.collapsible === "true",
    ...(v.size ? { size: v.size as AccordionSize } : {}),
    items,
  }) as AccordionProps;

export const accordionPage: ComponentPage = {
  id: "accordion",
  title: "Accordion",
  description: "Expandable sections, single or multiple.",
  playground: {
    options: [
      {
        id: "type",
        label: "Type",
        values: [{ value: "single" }, { value: "multiple" }],
        hint: "single opens one section; multiple allows several.",
      },
      {
        id: "collapsible",
        label: "Collapsible",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
        hint: "In single mode, allows closing the open section.",
      },
      {
        id: "size",
        label: "Size",
        values: [
          { value: "", label: "standard" },
          { value: "sm" },
          { value: "lg" },
        ],
        default: "",
        hint: "Trigger height and typography.",
      },
    ],
    render: (v) => Accordion(accordionProps(v)),
    code: (v) => `Accordion(${propsCode({ ...accordionProps(v), items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "AccordionItem[]",
      description: "Value, title, content, and disabled state.",
    },
    {
      name: "type",
      type: '"single" | "multiple"',
      default: '"single"',
      description: "One or several sections open at a time.",
    },
    {
      name: "collapsible",
      type: "boolean",
      default: "true",
      description: "In single mode, allows closing the open section.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      description: "Trigger height and typography. Omit for the standard size.",
    },
    {
      name: "value / onValueChange",
      type: "string | string[] | null and callback",
      description: "Controlled state (reactive getter) or initial value.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
