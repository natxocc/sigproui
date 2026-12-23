import type { ComponentPage } from "./page.ts";

const boxCode = `const box = (text, cls = "") =>
  div({
    class: "p-3 text-center " + cls,
    style: "background:var(--muted); border:1px solid var(--border); border-radius:calc(var(--radius) * 0.6); font-size:.8rem;",
  }, text);`;

export const layoutPage: ComponentPage = {
  id: "layout",
  title: "Layout (CSS)",
  description:
    'sigproui positioning utilities (import "sigproui/layout.css"): flexbox and a 12-column grid, plus spacing and sizes with compact classes like gap-4 or max-w-104. The grid uses grid-cols-1..12 and col-span-* for distribution. The scale is --sp-spacing (0.25rem) multiplied by the number.',
  usage: `import "sigproui/layout.css"
tag({ class: PROPS }, CONTENT)`,
  content: {
    type: "Child | Child[]",
    description:
      "The content to arrange goes here: any sigproui component, DOM element or text placed inside the tag. The utility classes lay out these children; the CSS itself renders nothing.",
  },
  demos: [
    {
      id: "flex",
      label: "Flex",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "flex flex-wrap items-center justify-between gap-4 w-full h-40 p-2", style: "border:1px dashed var(--border); border-radius:calc(var(--radius) * 0.6);" }, [
  box("A", "w-16"),
  box("B", "w-16"),
  box("C", "w-16"),
]);`,
    },
    {
      id: "basic",
      label: "Basic flexbox",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "flex flex-col gap-4 w-full" }, [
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
]);`,
    },
    {
      id: "alignment",
      label: "Alignment",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "flex items-center justify-between h-24 p-2 w-full max-w-96", style: "border:1px dashed var(--border); border-radius:calc(var(--radius) * 0.6);" }, [
  box("A"),
  box("B", "h-16"),
  box("C"),
]);`,
    },
    {
      id: "grid",
      label: "Grid (12 columns)",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "grid grid-cols-12 gap-2 w-full" }, [
  box("12 / 12", "col-span-12"),
  box("6 / 12", "col-span-6"),
  box("6 / 12", "col-span-6"),
  box("4 / 12", "col-span-4"),
  box("4 / 12", "col-span-4"),
  box("4 / 12", "col-span-4"),
  box("3", "col-span-3"),
  box("6", "col-span-6"),
  box("3", "col-span-3"),
]);`,
    },
    {
      id: "simple-grid",
      label: "Simple grid",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "grid grid-cols-3 gap-2 w-full max-w-96" }, [
  box("1"),
  box("2 (span 2)", "col-span-2"),
  box("3"),
  box("4"),
  box("5"),
]);`,
    },
    {
      id: "spacing",
      label: "Spacing & sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "flex flex-col gap-4 w-full" }, [
  div({ class: "flex flex-wrap items-center gap-2" }, [
    box("p-1", "p-1"),
    box("p-2", "p-2"),
    box("p-4", "p-4"),
    box("p-6", "p-6"),
  ]),
  div({ class: "flex flex-col gap-2 w-full max-w-96" }, [
    box("w-1/4", "w-1/4 h-8"),
    box("w-1/2", "w-1/2 h-8"),
    box("w-3/4", "w-3/4 h-8"),
  ]),
]);`,
    },
    {
      id: "position",
      label: "Position",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "relative h-32 w-full max-w-96", style: "border:1px dashed var(--border); border-radius:calc(var(--radius) * 0.6);" }, [
  box("top-right", "absolute top-2 right-2"),
  box("bottom-left", "absolute bottom-2 left-2"),
]);`,
    },
    {
      id: "order",
      label: "Order & growth",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import "sigproui/layout.css";

${boxCode}

return div({ class: "flex gap-2 w-full max-w-96" }, [
  box("A", "w-16 order-3"),
  box("B (flex-1)", "flex-1 order-1"),
  box("C", "w-16 order-2"),
]);`,
    },
  ],
  props: [
    { name: "flex / grid / block / hidden", type: "display", description: "display: flex, grid, block, inline-flex, inline-grid, none…" },
    { name: "flex-row / flex-col / flex-wrap", type: "flex-direction / flex-wrap", description: "Direction and wrapping of the flex container." },
    { name: "gap-* · gap-x-* · gap-y-*", type: "0…32 (× --sp-spacing)", description: "Gap between children; gap-4 = 1rem." },
    { name: "p-* / px-* / py-* / m-* …", type: "0…32 and auto (margin)", description: "Padding and margin on all axes and sides." },
    { name: "w-* / h-*", type: "numeric, fractions, full, screen, auto, fit", description: "w-64 = 16rem; w-1/2 = 50%; w-full = 100%." },
    { name: "max-w-* / min-w-* / max-h-* / min-h-*", type: "numeric, fractions, full, prose, none", description: "Size limits; max-w-104 = 26rem." },
    { name: "grid-cols-* / col-span-*", type: "1…12, none, subgrid, full", description: "12-column grid system. Use grid-cols-12 for a 12-column layout and col-span-* to distribute column width." },
    { name: "items-* / justify-* / place-*", type: "start, center, end, between, stretch…", description: "Alignment on both axes (flex and grid)." },
    { name: "order-* / flex-1 / grow / shrink", type: "0…12, first, last + flex", description: "Visual order and growth of children." },
    { name: "relative / absolute / inset-* / top-*…", type: "position + inset", description: "Absolute and relative positioning." },
    { name: "--sp-spacing", type: "0.25rem (token)", description: "Base unit of the entire numeric scale; redefine it in your CSS." },
  ],
};
