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
    'sigproui positioning utilities (import "sigproui/layout.css"): flexbox and a 12-column grid, plus spacing and sizes with compact classes like gap-4 or max-w-104. The grid uses grid-cols-1..12 and col-span-* for distribution. The scale is --sp-spacing (0.25rem) multiplied by the number.',
  playground: {
    options: [
      {
        id: "direction",
        label: "Direction",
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
        hint: "Distributes along the main axis: justify-content.",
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
        hint: "Aligns on the cross axis: align-items.",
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
      title: "Basic flexbox",
      description: "Row with wrapping and column with a maximum width.",
      code: `div({ class: "flex flex-wrap gap-2" }, [
  div({ class: "p-3 w-16" }, "A"),
  div({ class: "p-3 w-16" }, "B"),
  div({ class: "p-3 w-16" }, "C"),
  div({ class: "p-3 w-16" }, "D"),
])

div({ class: "flex flex-col gap-2 max-w-64" }, [
  div({ class: "p-3" }, "First"),
  div({ class: "p-3" }, "Second"),
])`,
      element: div({ class: "flex flex-col gap-4" }, [
        div({ class: "flex flex-wrap gap-2" }, [
          box("A", "w-16"),
          box("B", "w-16"),
          box("C", "w-16"),
          box("D", "w-16"),
        ]),
        div({ class: "flex flex-col gap-2 w-full max-w-64" }, [
          box("First"),
          box("Second"),
        ]),
      ]),
    },
    {
      title: "Alignment",
      description: "justify-between distributes to the ends; items-center centers vertically.",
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
      title: "Grid (12 columns)",
      description: "The grid is based on 12 columns. Use grid-cols-12 and col-span-* to distribute content.",
      code: `div({ class: "grid grid-cols-12 gap-2" }, [
  div({ class: "p-3 col-span-12" }, "12 / 12"),
  div({ class: "p-3 col-span-6" }, "6 / 12"),
  div({ class: "p-3 col-span-6" }, "6 / 12"),
  div({ class: "p-3 col-span-4" }, "4 / 12"),
  div({ class: "p-3 col-span-4" }, "4 / 12"),
  div({ class: "p-3 col-span-4" }, "4 / 12"),
  div({ class: "p-3 col-span-3" }, "3"),
  div({ class: "p-3 col-span-6" }, "6"),
  div({ class: "p-3 col-span-3" }, "3"),
])`,
      element: div({ class: "grid grid-cols-12 gap-2 w-full" }, [
        box("12 / 12", "col-span-12"),
        box("6 / 12", "col-span-6"),
        box("6 / 12", "col-span-6"),
        box("4 / 12", "col-span-4"),
        box("4 / 12", "col-span-4"),
        box("4 / 12", "col-span-4"),
        box("3", "col-span-3"),
        box("6", "col-span-6"),
        box("3", "col-span-3"),
      ]),
    },
    {
      title: "Simple grid",
      description: "You can also use smaller grids like grid-cols-3 with spans.",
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
      title: "Spacing and sizes",
      description: "Padding using the scale and fractional widths.",
      code: `div({ class: "flex items-center gap-2" }, [
  div({ class: "p-1" }, "p-1"),
  div({ class: "p-2" }, "p-2"),
  div({ class: "p-4" }, "p-4"),
  div({ class: "p-6" }, "p-6"),
])

div({ class: "flex flex-col gap-2" }, [
  div({ class: "w-1/4 h-8 p-2" }, "w-1/4"),
  div({ class: "w-1/2 h-8 p-2" }, "w-1/2"),
  div({ class: "w-3/4 h-8 p-2" }, "w-3/4"),
])`,
      element: div({ class: "flex flex-col gap-4" }, [
        div({ class: "flex flex-wrap items-center gap-2" }, [
          div({ class: "p-1 text-center", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "p-1"),
          div({ class: "p-2 text-center", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "p-2"),
          div({ class: "p-4 text-center", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "p-4"),
          div({ class: "p-6 text-center", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "p-6"),
        ]),
        div({ class: "flex flex-col gap-2 w-full max-w-96" }, [
          div({ class: "w-1/4 h-8 p-2", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "w-1/4"),
          div({ class: "w-1/2 h-8 p-2", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "w-1/2"),
          div({ class: "w-3/4 h-8 p-2", style: "background:var(--muted);border:1px solid var(--border);border-radius:calc(var(--radius) * 0.6);font-size:.8rem" }, "w-3/4"),
        ]),
      ]),
    },
    {
      title: "Position",
      description: "A relative container with absolute children in the corners.",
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
      title: "Order and growth",
      description: "order reorders without touching the DOM; flex-1 takes the remaining space.",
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
      description: "Direction and wrapping of the flex container.",
    },
    {
      name: "gap-* · gap-x-* · gap-y-*",
      type: "0…32 (× --sp-spacing)",
      description: "Gap between children; gap-4 = 1rem.",
    },
    {
      name: "p-* / px-* / py-* / m-* …",
      type: "0…32 and auto (margin)",
      description: "Padding and margin on all axes and sides.",
    },
    {
      name: "w-* / h-*",
      type: "numeric, fractions, full, screen, auto, fit",
      description: "w-64 = 16rem; w-1/2 = 50%; w-full = 100%.",
    },
    {
      name: "max-w-* / min-w-* / max-h-* / min-h-*",
      type: "numeric, fractions, full, prose, none",
      description: "Size limits; max-w-104 = 26rem.",
    },
    {
      name: "grid-cols-* / col-span-*",
      type: "1…12, none, subgrid, full",
      description: "12-column grid system. Use grid-cols-12 for a 12-column layout and col-span-* to distribute column width.",
    },
    {
      name: "items-* / justify-* / place-*",
      type: "start, center, end, between, stretch…",
      description: "Alignment on both axes (flex and grid).",
    },
    {
      name: "order-* / flex-1 / grow / shrink",
      type: "0…12, first, last + flex",
      description: "Visual order and growth of children.",
    },
    {
      name: "relative / absolute / inset-* / top-*…",
      type: "position + inset",
      description: "Absolute and relative positioning.",
    },
    {
      name: "--sp-spacing",
      type: "0.25rem (token)",
      description: "Base unit of the entire numeric scale; redefine it in your CSS.",
    },
  ],
};
