import { div } from "./dom.ts";
import type { ComponentPage } from "./page.ts";

/** Demo box: layout comes from * utilities; the inline style is only color. */
const box = (text: string, cls = ""): Element =>
  div(
    {
      class: cls ? `p-3 text-center ${cls}` : "p-3 text-center",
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
  `flex flex-${v.direction} justify-${v.justify} items-${v.items} gap-${v.gap}`;

export const layoutPage: ComponentPage = {
  id: "layout",
  title: "Layout (CSS)",
  description:
    'Utilidades de posicionamiento de sigproui (import "sigproui/layout.css"): flexbox, grid, espaciado y tamaños con clases compactas tipo gap-4 o max-w-104. La escala es --sp-spacing (0.25rem) multiplicada por el número.',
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
      div({ class: `${flexCls(v)} w-full h-40 p-2`, style: "border:1px dashed var(--border);border-radius:calc(var(--radius) * 0.6)" }, [
        box("A", "w-16"),
        box("B", "w-16"),
        box("C", "w-16"),
      ]),
    code: (v) =>
      `div({ class: "${flexCls(v)} w-full h-40 p-2" }, [\n  box("A"), box("B"), box("C"),\n])`,
  },
  examples: [
    {
      title: "Flexbox básico",
      description: "Fila con wrap y columna con ancho máximo.",
      code: `div({ class: "flex flex-wrap gap-2" }, [
  div({ class: "p-3 w-16" }, "A"),
  div({ class: "p-3 w-16" }, "B"),
  div({ class: "p-3 w-16" }, "C"),
])

div({ class: "flex flex-col gap-2 max-w-64" }, [
  div({ class: "p-3" }, "Primero"),
  div({ class: "p-3" }, "Segundo"),
])`,
      element: div({ class: "flex flex-col gap-4" }, [
        div({ class: "flex flex-wrap gap-2" }, [
          box("A", "w-16"),
          box("B", "w-16"),
          box("C", "w-16"),
          box("D", "w-16"),
        ]),
        div({ class: "flex flex-col gap-2 w-full max-w-64" }, [
          box("Primero"),
          box("Segundo"),
        ]),
      ]),
    },
    {
      title: "Alineación",
      description: "justify-between reparte los extremos; items-center centra en vertical.",
      code: `div({ class: "flex items-center justify-between h-24 p-2" }, [
  div({ class: "p-3" }, "A"),
  div({ class: "p-3 h-16" }, "B"),
  div({ class: "p-3" }, "C"),
])`,
      element: div(
        frame("flex items-center justify-between h-24 p-2 w-full max-w-96"),
        [box("A"), box("B", "h-16"), box("C")],
      ),
    },
    {
      title: "Grid",
      description: "Tres columnas con gap; una celda ocupa dos.",
      code: `div({ class: "grid grid-cols-3 gap-2" }, [
  div({ class: "p-3" }, "1"),
  div({ class: "p-3 col-span-2" }, "2 (span 2)"),
  div({ class: "p-3" }, "3"),
  div({ class: "p-3" }, "4"),
  div({ class: "p-3" }, "5"),
])`,
      element: div({ class: "grid grid-cols-3 gap-2 w-full max-w-96" }, [
        box("1"),
        box("2 (span 2)", "col-span-2"),
        box("3"),
        box("4"),
        box("5"),
      ]),
    },
    {
      title: "Espaciado y tamaños",
      description: "Padding con la escala y anchos fraccionados.",
      code: `div({ class: "flex items-center gap-2" }, [
  div({ class: "p-1" }, "p-1"),
  div({ class: "p-2" }, "p-2"),
  div({ class: "p-4" }, "p-4"),
  div({ class: "p-6" }, "p-6"),
])

div({ class: "flex flex-col gap-2" }, [
  div({ class: "w-1/4 h-6" }, "w-1/4"),
  div({ class: "w-1/2 h-6" }, "w-1/2"),
  div({ class: "w-3/4 h-6" }, "w-3/4"),
])`,
      element: div({ class: "flex flex-col gap-4" }, [
        div({ class: "flex flex-wrap items-center gap-2" }, [
          box("p-1", "p-1"),
          box("p-2", "p-2"),
          box("p-4", "p-4"),
          box("p-6", "p-6"),
        ]),
        div({ class: "flex flex-col gap-2 w-full max-w-96" }, [
          box("w-1/4", "w-1/4 h-8 p-2 text-left"),
          box("w-1/2", "w-1/2 h-8 p-2 text-left"),
          box("w-3/4", "w-3/4 h-8 p-2 text-left"),
        ]),
      ]),
    },
    {
      title: "Posición",
      description: "Un contenedor relative con hijos absolute en las esquinas.",
      code: `div({ class: "relative h-32" }, [
  div({ class: "absolute top-2 right-2 p-2" }, "top-right"),
  div({ class: "absolute bottom-2 left-2 p-2" }, "bottom-left"),
])`,
      element: div(
        { ...frame("relative h-32 w-full max-w-96") },
        [
          box("top-right", "absolute top-2 right-2 p-2"),
          box("bottom-left", "absolute bottom-2 left-2 p-2"),
        ],
      ),
    },
    {
      title: "Orden y crecimiento",
      description: "order reordena sin tocar el DOM; flex-1 ocupa el hueco.",
      code: `div({ class: "flex gap-2" }, [
  div({ class: "p-3 w-16 order-3" }, "A"),
  div({ class: "p-3 flex-1 order-1" }, "B (flex-1)"),
  div({ class: "p-3 w-16 order-2" }, "C"),
])`,
      element: div({ class: "flex gap-2 w-full max-w-96" }, [
        box("A", "w-16 order-3"),
        box("B (flex-1)", "flex-1 order-1"),
        box("C", "w-16 order-2"),
      ]),
    },
  ],
  options: [
    {
      name: "flex / grid / block / hidden",
      type: "display",
      description: "display: flex, grid, block, inline-flex, inline-grid, none…",
    },
    {
      name: "flex-row / flex-col / flex-wrap",
      type: "flex-direction / flex-wrap",
      description: "Dirección y envoltura del contenedor flex.",
    },
    {
      name: "gap-* · gap-x-* · gap-y-*",
      type: "0…32 (× --sp-spacing)",
      description: "Separación entre hijos; gap-4 = 1rem.",
    },
    {
      name: "p-* / px-* / py-* / m-* …",
      type: "0…32 y auto (margin)",
      description: "Padding y margin en todos los ejes y lados.",
    },
    {
      name: "w-* / h-*",
      type: "numéricos, fracciones, full, screen, auto, fit",
      description: "w-64 = 16rem; w-1/2 = 50%; w-full = 100%.",
    },
    {
      name: "max-w-* / min-w-* / max-h-* / min-h-*",
      type: "numéricos, fracciones, full, prose, none",
      description: "Límites de tamaño; max-w-104 = 26rem.",
    },
    {
      name: "grid-cols-* / col-span-*",
      type: "1…12, none, subgrid, full",
      description: "Columnas del grid y celdas que ocupan varias.",
    },
    {
      name: "items-* / justify-* / place-*",
      type: "start, center, end, between, stretch…",
      description: "Alineación en ambos ejes (flex y grid).",
    },
    {
      name: "order-* / flex-1 / grow / shrink",
      type: "0…12, first, last + flex",
      description: "Orden visual y crecimiento de los hijos.",
    },
    {
      name: "relative / absolute / inset-* / top-*…",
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
