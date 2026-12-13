import { Accordion } from "../../src/index.ts";
import type { AccordionProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  {
    value: "q1",
    title: "¿Qué es SigPro?",
    content: p("Un framework reactivo en vanilla JS, sin build obligatorio."),
  },
  {
    value: "q2",
    title: "¿Y sigproui?",
    content: p("El catálogo de componentes shadcn sobre su reactividad."),
  },
  {
    value: "q3",
    title: "Sección deshabilitada",
    content: p("No deberías poder abrirme."),
    disabled: true,
  },
];

const accordionProps = (v: Record<string, string>): AccordionProps =>
  ({
    type: v.type,
    collapsible: v.collapsible === "true",
    items,
  }) as AccordionProps;

export const accordionPage: ComponentPage = {
  id: "accordion",
  title: "Accordion",
  description: "Secciones expandibles, simples o múltiples.",
  playground: {
    options: [
      {
        id: "type",
        label: "Tipo",
        values: [{ value: "single" }, { value: "multiple" }],
        hint: "single abre una sección; multiple permite varias.",
      },
      {
        id: "collapsible",
        label: "Colapsable",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
        hint: "En single, permite cerrar la sección abierta.",
      },
    ],
    render: (v) => Accordion(accordionProps(v)),
    code: (v) => `Accordion(${propsCode({ ...accordionProps(v), items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "AccordionItem[]",
      description: "Valor, título, contenido y estado deshabilitado.",
    },
    {
      name: "type",
      type: '"single" | "multiple"',
      default: '"single"',
      description: "Una o varias secciones abiertas a la vez.",
    },
    {
      name: "collapsible",
      type: "boolean",
      default: "true",
      description: "En single, permite cerrar la sección abierta.",
    },
    {
      name: "value / onValueChange",
      type: "string | string[] | null y callback",
      description: "Estado controlado (getter reactivo) o inicial.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
