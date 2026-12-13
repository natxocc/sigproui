import { div } from "./dom.ts";
import type { ComponentPage } from "./page.ts";

/** Demo box: layout comes from sp-* utilities; the inline style is only color. */
const box = (text: string, cls = ""): Element =>
  div(
    {
      class: cls ? `sp-p-3 sp-text-center ${cls}` : "sp-p-3 sp-text-center",
      style:
        "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem",
    },
    text,
  );

const frame = (cls: string): Record<string, string> => ({
  class: cls,
  style:
    "border:1px dashed var(--border);border-radius:calc(var(--radius) * 0.6)",
});

const flexCls = (v: Record<string, string>): string =>
  `sp-flex sp-flex-${v.direction} sp-justify-${v.justify} sp-items-${v.items} sp-gap-${v.gap}`;

export const layoutPage: ComponentPage = {
  id: "layout",
  title: "Layout (CSS)",
  description:
    'Utilidades de posicionamiento de sigproui (import "sigproui/layout.css"): flexbox, grid, espaciado y tamaños con clases compactas tipo sp-gap-4 o sp-max-w-104. La escala es --sp-spacing (0.25rem) multiplicada por el número.',
  playground: {
    options: [
      {
        id: "direction",
        label: "Dirección",
        values: [{ value: "row" }, { value: "col" }],
      },
      {
        id: "justify",
        label: "Justify",
        values: [
          { value: "start" },
          { value: "center" },
          { value: "end" },
          { value: "between" },
        ],
        hint: "Reparte el eje principal: justify-content.",
      },
      {
        id: "items",
        label: "Items",
        values: [
          { value: "start" },
          { value: "center" },
          { value: "end" },
          { value: "stretch" },
        ],
        hint: "Alinea en el eje cruzado: align-items.",
      },
      {
        id: "gap",
        label: "Gap",
        values: [
          { value: "1" },
          { value: "2" },
          { value: "4" },
          { value: "8" },
        ],
        hint: "4 × --sp-spacing = 1rem.",
      },
    ],
    render: (v) =>
      div({ class: `${flexCls(v)} sp-w-full sp-h-40 sp-p-2`, style: "border:1px dashed var(--border);border-radius:calc(var(--radius) * 0.6)" }, [
        box("A", "sp-w-16"),
        box("B", "sp-w-16"),
        box("C", "sp-w-16"),
      ]),
    code: (v) =>
      `div({ class: "${flexCls(v)} sp-w-full sp-h-40 sp-p-2" }, [\n  box("A"), box("B"), box("C"),\n])`,
  },
  examples: [
    {
      title: "Flexbox básico",
      description: "Fila con wrap y columna con ancho máximo.",
      code: `div({ class: "sp-flex sp-flex-wrap sp-gap-2" }, [
  div({ class: "sp-p-3 sp-w-16" }, "A"),
  div({ class: "sp-p-3 sp-w-16" }, "B"),
  div({ class: "sp-p-3 sp-w-16" }, "C"),
])

div({ class: "sp-flex sp-flex-col sp-gap-2 sp-max-w-64" }, [
  div({ class: "sp-p-3" }, "Primero"),
  div({ class: "sp-p-3" }, "Segundo"),
])`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-4" }, [
        div({ class: "sp-flex sp-flex-wrap sp-gap-2" }, [
          box("A", "sp-w-16"),
          box("B", "sp-w-16"),
          box("C", "sp-w-16"),
          box("D", "sp-w-16"),
        ]),
        div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-64" }, [
          box("Primero"),
          box("Segundo"),
        ]),
      ]),
    },
    {
      title: "Alineación",
      description: "justify-between reparte los extremos; items-center centra en vertical.",
      code: `div({ class: "sp-flex sp-items-center sp-justify-between sp-h-24 sp-p-2" }, [
  div({ class: "sp-p-3" }, "A"),
  div({ class: "sp-p-3 sp-h-16" }, "B"),
  div({ class: "sp-p-3" }, "C"),
])`,
      element: div(
        frame("sp-flex sp-items-center sp-justify-between sp-h-24 sp-p-2 sp-w-full sp-max-w-96"),
        [box("A"), box("B", "sp-h-16"), box("C")],
      ),
    },
    {
      title: "Grid",
      description: "Tres columnas con gap; una celda ocupa dos.",
      code: `div({ class: "sp-grid sp-grid-cols-3 sp-gap-2" }, [
  div({ class: "sp-p-3" }, "1"),
  div({ class: "sp-p-3 sp-col-span-2" }, "2 (span 2)"),
  div({ class: "sp-p-3" }, "3"),
  div({ class: "sp-p-3" }, "4"),
  div({ class: "sp-p-3" }, "5"),
])`,
      element: div({ class: "sp-grid sp-grid-cols-3 sp-gap-2 sp-w-full sp-max-w-96" }, [
        box("1"),
        box("2 (span 2)", "sp-col-span-2"),
        box("3"),
        box("4"),
        box("5"),
      ]),
    },
    {
      title: "Espaciado y tamaños",
      description: "Padding con la escala y anchos fraccionados.",
      code: `div({ class: "sp-flex sp-items-center sp-gap-2" }, [
  div({ class: "sp-p-1" }, "p-1"),
  div({ class: "sp-p-2" }, "p-2"),
  div({ class: "sp-p-4" }, "p-4"),
  div({ class: "sp-p-6" }, "p-6"),
])

div({ class: "sp-flex sp-flex-col sp-gap-2" }, [
  div({ class: "sp-w-1/4 sp-h-6" }, "w-1/4"),
  div({ class: "sp-w-1/2 sp-h-6" }, "w-1/2"),
  div({ class: "sp-w-3/4 sp-h-6" }, "w-3/4"),
])`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-4" }, [
        div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
          box("p-1", "sp-p-1"),
          box("p-2", "sp-p-2"),
          box("p-4", "sp-p-4"),
          box("p-6", "sp-p-6"),
        ]),
        div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-96" }, [
          box("w-1/4", "sp-w-1/4 sp-h-8 sp-p-2 sp-text-left"),
          box("w-1/2", "sp-w-1/2 sp-h-8 sp-p-2 sp-text-left"),
          box("w-3/4", "sp-w-3/4 sp-h-8 sp-p-2 sp-text-left"),
        ]),
      ]),
    },
    {
      title: "Posición",
      description: "Un contenedor relative con hijos absolute en las esquinas.",
      code: `div({ class: "sp-relative sp-h-32" }, [
  div({ class: "sp-absolute sp-top-2 sp-right-2 sp-p-2" }, "top-right"),
  div({ class: "sp-absolute sp-bottom-2 sp-left-2 sp-p-2" }, "bottom-left"),
])`,
      element: div(
        { ...frame("sp-relative sp-h-32 sp-w-full sp-max-w-96") },
        [
          box("top-right", "sp-absolute sp-top-2 sp-right-2 sp-p-2"),
          box("bottom-left", "sp-absolute sp-bottom-2 sp-left-2 sp-p-2"),
        ],
      ),
    },
    {
      title: "Orden y crecimiento",
      description: "order reordena sin tocar el DOM; sp-flex-1 ocupa el hueco.",
      code: `div({ class: "sp-flex sp-gap-2" }, [
  div({ class: "sp-p-3 sp-w-16 sp-order-3" }, "A"),
  div({ class: "sp-p-3 sp-flex-1 sp-order-1" }, "B (flex-1)"),
  div({ class: "sp-p-3 sp-w-16 sp-order-2" }, "C"),
])`,
      element: div({ class: "sp-flex sp-gap-2 sp-w-full sp-max-w-96" }, [
        box("A", "sp-w-16 sp-order-3"),
        box("B (flex-1)", "sp-flex-1 sp-order-1"),
        box("C", "sp-w-16 sp-order-2"),
      ]),
    },
  ],
  options: [
    {
      name: "sp-flex / sp-grid / sp-block / sp-hidden",
      type: "display",
      description: "display: flex, grid, block, inline-flex, inline-grid, none…",
    },
    {
      name: "sp-flex-row / sp-flex-col / sp-flex-wrap",
      type: "flex-direction / flex-wrap",
      description: "Dirección y envoltura del contenedor flex.",
    },
    {
      name: "sp-gap-* · sp-gap-x-* · sp-gap-y-*",
      type: "0…32 (× --sp-spacing)",
      description: "Separación entre hijos; gap-4 = 1rem.",
    },
    {
      name: "sp-p-* / sp-px-* / sp-py-* / sp-m-* …",
      type: "0…32 y auto (margin)",
      description: "Padding y margin en todos los ejes y lados.",
    },
    {
      name: "sp-w-* / sp-h-*",
      type: "numéricos, fracciones, full, screen, auto, fit",
      description: "w-64 = 16rem; w-1/2 = 50%; w-full = 100%.",
    },
    {
      name: "sp-max-w-* / sp-min-w-* / sp-max-h-* / sp-min-h-*",
      type: "numéricos, fracciones, full, prose, none",
      description: "Límites de tamaño; max-w-104 = 26rem.",
    },
    {
      name: "sp-grid-cols-* / sp-col-span-*",
      type: "1…12, none, subgrid, full",
      description: "Columnas del grid y celdas que ocupan varias.",
    },
    {
      name: "sp-items-* / sp-justify-* / sp-place-*",
      type: "start, center, end, between, stretch…",
      description: "Alineación en ambos ejes (flex y grid).",
    },
    {
      name: "sp-order-* / sp-flex-1 / sp-grow / sp-shrink",
      type: "0…12, first, last + flex",
      description: "Orden visual y crecimiento de los hijos.",
    },
    {
      name: "sp-relative / sp-absolute / sp-inset-* / sp-top-*…",
      type: "position + inset",
      description: "Posicionamiento absoluto y relativo.",
    },
    {
      name: "--sp-spacing",
      type: "0.25rem (token)",
      description: "Unidad base de toda la escala numérica; redifínela en tu CSS.",
    },
  ],
};
